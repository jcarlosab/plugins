// The permission prompt can close the popup. Keep the pending choice in the
// extension session until Chrome has granted access, even if the worker sleeps.
const jobs = new Map()
const jobKey = host => 'pending:' + host

async function finish(host) {
  const name = jobKey(host)
  const job = (await chrome.storage.session.get(name))[name]
  if (!job) return {found:true}
  if (Date.now() - job.time > 300000) {
    await chrome.storage.session.remove(name)
    return {failed:true}
  }
  if (!await chrome.permissions.contains({origins:[host]})) return {pending:true}
  const {tabId, key, theme, id} = job
  const regs = await chrome.scripting.getRegisteredContentScripts({ids:[id]})
  if (!regs.length) {
    await chrome.scripting.registerContentScripts([{id,matches:[host],js:['content.js']}])
  }
  await chrome.scripting.executeScript({target:{tabId},files:['content.js']})
  const result = await chrome.tabs.sendMessage(tabId,{mode:'theme',key,theme},{frameId:0})
  await chrome.storage.session.remove(name)
  return result
}

// Serialize permission events and popup messages for the same host.
function enqueue(host, task) {
  const promise = (jobs.get(host) || Promise.resolve()).then(task,task)
  jobs.set(host,promise)
  const clear = () => {if(jobs.get(host)===promise) jobs.delete(host)}
  promise.then(clear,clear)
  return promise
}
chrome.permissions.onAdded.addListener(({origins=[]})=>{
  for (const host of origins) enqueue(host,()=>finish(host)).catch(console.error)
})
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
  if (sender.url!==chrome.runtime.getURL('popup.html') || msg.type!=='themeRequest') return
  const {host,action}=msg
  enqueue(host,async()=>{
    if (action==='cancel') {
      await chrome.storage.session.remove(jobKey(host))
      return {}
    }
    if (action==='prepare') {
      await chrome.storage.session.set({[jobKey(host)]:{...msg,time:Date.now()}})
    }
    return finish(host)
  }).then(reply,e=>{console.error(e);reply({failed:true})})
  return true
})
