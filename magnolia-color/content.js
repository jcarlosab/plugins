;(() => {
  function palette({color, dark}) {
    const rgb = hex => hex.slice(1).match(/../g).map(x=>parseInt(x,16))
    const mix = (a,b,f) => {
      const right = rgb(b)
      return '#'+rgb(a).map((v,i)=>Math.round(v*(1-f)+right[i]*f).toString(16).padStart(2,'0')).join('')
    }
    const lum = hex => rgb(hex).map(v=>v/255).reduce((sum,v,i)=>
      sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0)
    const white='#ffffff', night='#0c101b'
    let accent=color, link=color
    while (lum(accent)>.175) accent=mix(accent,night,.07)
    if (dark) while (lum(link)<.51) link=mix(link,white,.08)
    const bg=mix(night,color,.09), panel=mix('#1b1e29',color,.09)
    return {
      bar:mix(white,accent,.19), barHover:mix(white,accent,.35),
      accent, deep:mix(accent,night,.24), nav:mix(accent,night,.5),
      link:dark?link:accent, on:white, onNav:mix(white,color,.36),
      bg:dark?bg:mix(white,accent,.075), panel:dark?panel:mix(white,accent,.018),
      raised:dark?mix(panel,white,.065):mix(white,accent,.115),
      hover:dark?mix(panel,link,.19):mix(white,accent,.16),
      line:dark?mix(panel,white,.21):mix(white,accent,.28),
      edge:dark?mix(panel,white,.34):mix(white,accent,.43),
      ink:dark?'#f4f6ff':mix(night,accent,.22),
      muted:dark?'#c3cadb':mix('#465064',accent,.18)
    }
  }
  if(location.protocol==='chrome-extension:'){globalThis.makePalette=palette;return}
  if(globalThis.magnoliaThemes2) return
  globalThis.magnoliaThemes2=true
  const key=location.origin+location.pathname.replace(/\/$/,'')
  const themeURL=/\/VAADIN\/themes\/(duckteal|resurface-admincentral|admincentral|resurface)\//i
  const isAdmin= /\/\.magnolia\/admincentral(?:\/|$)/i.test(location.pathname)
  const style=document.createElement('style')
  const svgNode=name=>document.createElementNS('http://www.w3.org/2000/svg',name)
  const svg=svgNode('svg'), filter=svgNode('filter'), flood=svgNode('feFlood'), mask=svgNode('feComposite')
  svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none'
  svg.setAttribute('aria-hidden','true')
  filter.id='magnolia-color-icon-'+crypto.getRandomValues(new Uint32Array(1))[0]
  mask.setAttribute('in2','SourceAlpha')
  mask.setAttribute('operator','in')
  filter.append(flood,mask)
  const lightFilter=filter.cloneNode(true)
  lightFilter.id=filter.id+'-light'
  const appIconFilter=svgNode('filter'), tint=svgNode('feColorMatrix')
  appIconFilter.id=filter.id+'-apps'
  tint.setAttribute('color-interpolation-filters','sRGB')
  appIconFilter.append(tint)
  svg.append(filter,lightFilter,appIconFilter)
  const originals=new Map()
  const lookup=new Map()
  for(const [role,list] of Object.entries({
    accent:'008246 00a259 599900 689f38 007d43 95be5c 9bc266',
    deep:'0c5f34 006b38 006636',
    hover:'e8f8ed b6edc7 eaf2df',
    panel:'ffffff fefefe',
    bg:'f5f4f6 f5f5f5 fafafa f7f7f7',
    raised:'e1dfe4 e8e8e8 e6e6e6 eeeeee',
    line:'c8c5cd d8d8d8 c9c9c9 c1c1c1 cccccc',
    edge:'b2b2b2 a3a3a3 9d98a1 918a9b',
    muted:'756d80 595959 4d4d4d 474747 454049',
    ink:'17151b 28252e 1a1a1a 1a171a 2f2b38 000000 333333'
  })) for(const hex of list.split(' ')) lookup.set(hex.match(/../g).map(x=>parseInt(x,16)).join(', '),role)
  const eligibleRules=new WeakMap()
  function eligible(rule){
    const cached=eligibleRules.get(rule)
    if(cached!==undefined) return cached
    const selectors=rule.selectorText.split(',').map(s=>s.trim())
    const matches=!selectors.some(s=>/horizontallayout-header|\.header\b|findbar(?!AndApplauncher)|slot-menu-component|slot-badge-layout|slot-favorites|slot-logo|shell-tabsheet/i.test(s) ||
        /(?:^|[\s>])(?:html|body|\.v-app(?:-loading)?|\.viewportLayout|\.shell|\.v-verticallayout-shell|\.v-verticallayout-v-app-launcher|\.v-app-launcher|\.findbarAndApplauncher|\.app-list(?:\.section)?(?:::after)?|\.spacer)$/.test(s)) && rule.style.cssText.includes('rgb(')
    eligibleRules.set(rule,matches)
    return matches
  }
  const edgeColors=new Map([
    ['0, 130, 70','accent'],['4, 86, 48','deep'],['0, 232, 125','onNav'],
    ['182, 237, 199','line'],['168, 236, 204','onNav']
  ])
  function recolor(rules,p) {
    for(const rule of rules){
      if(rule.cssRules) recolor(rule.cssRules,p)
      if(!rule.selectorText || !rule.style) continue
      if(!eligible(rule)) continue
      const inverted=/actionbar|notification|tooltip|row-selected|button-primary|button-commit|item:hover/.test(rule.selectorText)
      const decl=rule.style
      const changes=[]
      for(const prop of decl){
        if(!/color$|^(fill|stroke|background-image|box-shadow)$/.test(prop)) continue
        const value=decl.getPropertyValue(prop)
        if(!value.includes('rgb(')||value.includes('url(')) continue
        const bg=prop.startsWith('background'), fg=/^(color|fill|stroke)$/.test(prop)
        const next=value.replace(/rgb\(([\d, ]+)\)/g,(original,n)=>{
          if(/^(border|outline|box-shadow)/.test(prop) && edgeColors.has(n)) return p[edgeColors.get(n)]
          if(prop==='box-shadow') return original
          const role=lookup.get(n)
          if(!role) return original
          if(role==='panel' && fg) return p.on
          if(role==='ink' && bg) return p.nav
          if((role==='accent'||role==='deep') && fg) return inverted?p.on:p.link
          if((role==='line'||role==='edge'||role==='raised') && fg) return inverted?p.on:p.muted
          if(role==='raised' && !bg) return p.line
          return p[role]
        })
        if(next!==value) changes.push([prop,value,decl.getPropertyPriority(prop),next])
      }
      if(changes.length){
        originals.set(decl,changes)
        for(const [prop,,,next] of changes) decl.setProperty(prop,next,decl.getPropertyPriority(prop))
      }
    }
  }
  function searchRules(p){
    const chipStates=['default','hover','active','focus'].map(state=>{
      const strong=state==='hover'||state==='active'
      return `
        --mgnl-chip-selected-border-${state}:1px solid ${strong?p.deep:p.accent}!important;
        --mgnl-chip-selected-color-background-${state}:${strong?p.line:p.bar}!important;
        --mgnl-chip-selected-color-label-${state}:${p.nav}!important;
        --mgnl-chip-selected-color-descriptive-icon-${state}:${p.deep}!important;
        --mgnl-chip-selected-color-action-icon-${state}:${p.accent}!important;`
    }).join('')
    return `
      :root, .mgnl-dialog, .mgnl-toolbar {
        --mgnl-border-color-primary-base-default:${p.accent}!important;
        --mgnl-border-color-primary-base-hover:${p.deep}!important;
        --mgnl-border-color-primary-mid-default:${p.edge}!important;
        --mgnl-border-color-primary-dim-default:${p.bar}!important;
        --mgnl-border-color-primary-dim-hover:${p.barHover}!important;
        --mgnl-input-neutral-border-hover:1px solid ${p.accent}!important;
        --mgnl-input-neutral-border-focus:2px solid ${p.accent}!important;
        --mgnl-focus-outline-neutral-default:0 0 0 2px white,0 0 0 4px ${p.accent}!important;
        --mgnl-focus-outline-neutral-inset:2px solid ${p.accent}!important;
        --mgnl-icon-button-neutral-focus-outline-focus:2px solid ${p.accent}!important;
        --mgnl-chip-unselected-border-hover:1px solid ${p.accent}!important;
        --mgnl-chip-unselected-border-focus:1px solid ${p.accent}!important;
        --mgnl-chip-unselected-border-active:1px solid ${p.deep}!important;
        ${chipStates}
      }`
  }
  const frameSheets=new WeakMap()
  let frameCss
  function syncFrame(frame){
    const doc=frame.contentDocument
    if(!doc?.head) return
    const sheet=frameSheets.get(doc)
    if(!frameCss){
      sheet?.remove()
      frameSheets.delete(doc)
      return
    }
    const editor=frame.id==='mgnl-pageeditor'
    if(!editor && !/warp|global-search/i.test(frame.src+' '+frame.id+' '+frame.className) &&
       !doc.querySelector('link[href*="warp-frontend"],.mgnl-dialog,.mgnl-toolbar,.mgnl-input-group')) return
    const css=editor?frameCss.editor:frameCss.search
    const node=sheet || doc.createElement('style')
    node.textContent=css
    if(!node.isConnected) doc.head.append(node)
    frameSheets.set(doc,node)
  }
  function restore(){
    for(const [decl,changes] of originals)
      for(const [prop,value,priority] of changes) decl.setProperty(prop,value,priority)
    originals.clear()
    style.remove()
    svg.remove()
    frameCss=null
    if(config) document.querySelectorAll('iframe').forEach(syncFrame)
  }
  function editorRules(p){
    const bar='div.mgnlEditorBar:is(.area,.component):not(.mgnlProtectEditorBar,.moveSource,.moveTarget,.moveOver)'
    return `
      ${bar} {background-color:${p.bar}!important;color:#17151b!important}
      ${bar}:hover {background-color:${p.barHover}!important}
      ${bar}.childFocus {background-color:${p.deep}!important;color:white!important}
      ${bar}.focus, ${bar}:focus-visible,
      div.mgnlEditorBar.area.childFocus ~ ${bar}.component.focus,
      div.mgnlEditorBar.area.childFocus ~ * ${bar}.component.focus {
        background-color:${p.nav}!important;color:white!important
      }
      div.mgnlEditorBar.mgnlProtectEditorBar:not(.moveSource,.moveTarget,.moveOver) {
        border-color:${p.accent}!important;color:${p.deep}!important
      }
      div.mgnlEditorBar.mgnlProtectEditorBar :is(.icon-edit,.icon-move) {border-color:${p.accent}!important}
    `
  }
  function extra(p,dark){
    const favorites='.popupContent .favourite-config'
    const tile=favorites+' .favourite-config-container .app-container .app'
    const trigger=':is(.v-slot-favorites,.slot-favorites) :is(button,.v-button)'
    return `
    ${trigger}:not(:is(:disabled,.v-disabled)) :is(.v-icon,.icon) {color:${p.link}!important}
    ${trigger}:not(:is(:disabled,.v-disabled)):is(:hover,:focus-visible,[aria-expanded="true"]) {
      background-color:${p.bar}!important;color:${p.deep}!important
    }
    ${trigger}:not(:is(:disabled,.v-disabled)):is(:hover,:focus-visible,[aria-expanded="true"]) :is(.v-icon,.icon) {color:inherit!important}
    ${trigger}:focus-visible, ${tile}:focus-visible {outline:2px solid ${p.link}!important;outline-offset:2px}
    ${favorites} {background-color:${p.panel}!important;color:${p.ink}!important}
    ${tile}:not(:is(.selected,:hover,:focus-visible)) {
      background-color:${p.raised}!important;border-color:${p.line}!important;color:${p.ink}!important
    }
    ${tile}:not(:is(.selected,:hover,:focus-visible)) :is(.v-caption-label,.v-captiontext) {color:${p.ink}!important}
    ${tile} .icon .v-icon {color:${p.accent}!important}
    ${tile}:is(:hover,:focus-visible) {background-color:${p.accent}!important;border-color:${p.accent}!important}
    ${tile}.selected {background-color:${p.nav}!important;border-color:${p.nav}!important}
    ${tile}.selected:is(:hover,:focus-visible) {background-color:${p.deep}!important;border-color:${p.deep}!important}
    ${tile}.selected .selected-icon .icon {background-color:${p.accent}!important;color:white!important}
    ${tile}:is(.selected,:hover,:focus-visible) :is(.v-caption-label,.v-captiontext,.icon .v-icon) {color:white!important}
    ${tile}:is(.selected,:hover,:focus-visible) .icon :is(img,svg) {filter:brightness(0) invert(1)!important}
    .v-app .v-app-launcher .favourite-apps-container .app-list.section .app-tile-container button,
    .v-app .item-count-layout {background-color:${p.accent}!important;color:white!important}
    .v-app .item-count-layout .indicator {color:white!important}
    .v-app .v-app-launcher .favourite-apps-container .app-list.section .app-tile-container button:hover,
    .v-app :is(.v-slot-task-badge-layout,.v-slot-notification-badge-layout):hover .item-count-layout {background-color:${p.deep}!important}
    .v-app .v-actionbar, .v-app .v-actionbar-section-title {background-color:${p.nav}!important;color:white!important}
    .v-app .v-actionbar :is(.v-action,.v-label,.v-caption,.v-actionbar-toggle) {color:white!important}
    .v-app .v-actionbar .v-action:not(.v-disabled) .v-icon {color:${p.onNav}!important}
    .v-app .v-actionbar .v-action:not(.v-disabled):hover .v-icon {color:white!important}
    .v-app .v-actionbar .v-action:not(.v-disabled):hover {background-color:${p.accent}!important}
    .v-app .v-app-launcher .app-list.section .app-tile-container,
    .v-app .v-app-launcher .item:not(.section):not(:hover) {background-color:${p.raised}!important;color:${p.ink}!important}
    .v-app .v-app-launcher .group-container:is(.editor,.developer) .app-list.section .app-tile-container {
      --mc-launcher-icon:${p.accent};
      --mc-launcher-filter:url(#${lightFilter.id});
      background:#f5f5f5!important;color:#17151b!important
    }
    .v-app .v-app-launcher .group-container.developer .app-list.section .app-tile-container,
    .v-app .v-app-launcher .group-container.developer .app-list.section .app-tile-container .item:not(.section):not(:hover) {
      background:#fff!important;border:1px solid #e1dfe4!important
    }
    .v-app .v-app-launcher .group-container.editor .app-list.section .app-tile-container .item:not(.section):not(:hover) {background:#fff!important}
    .v-app .v-app-launcher .group-container:is(.editor,.developer) .app-tile-container :is(.app-tile-container-title,.item:not(:hover),.item:not(:hover) .label) {color:#17151b!important}
    .v-app .v-app-launcher .app-tile-container-title,
    .v-app .v-app-launcher .app-tile-container-title .icon,
    .v-app .v-app-launcher .item:not(.v-disabled) :is(.icon,.v-icon),
    .v-app .v-app-launcher .item.active:before {color:var(--mc-launcher-icon,${p.link})!important}
    .v-app .v-app-launcher .item:not(.v-disabled) :is(.icon img,img.icon,.icon svg,svg.icon),
    .v-app .v-app-launcher .app-tile-container-title .icon img {filter:var(--mc-launcher-filter,url(#${filter.id}))!important}
    .v-app .v-app-launcher .item:not(.section):hover :is(.icon,.v-icon),
    .v-app .v-app-launcher .item.active:not(.section):hover:before {color:white!important}
    .v-app .v-app-launcher .item:not(.section):hover :is(.icon img,img.icon,.icon svg,svg.icon) {filter:brightness(0) invert(1)!important}
    .v-app .v-grid .v-grid-header .v-grid-cell, .v-app .v-treegrid .v-treegrid-header .v-treegrid-cell {background-color:${p.raised}!important;color:${p.ink}!important}
    .v-window-outerheader {background:#fff!important;color:#17151b!important}
    .v-window-outerheader :is(.v-window-header,.v-window-closebox,.mgnl-window-widthtogglebox,.v-window-maximizebox,.v-window-restorebox) {
      background:transparent!important;color:#17151b!important
    }
    .v-window-outerheader :is(.v-window-closebox,.mgnl-window-widthtogglebox,.v-window-maximizebox,.v-window-restorebox)::before {
      background-color:transparent!important;color:inherit!important;
      background-image:linear-gradient(to right,transparent,${p.bar})!important
    }
    .v-window-outerheader :is(.v-window-closebox,.mgnl-window-widthtogglebox,.v-window-maximizebox,.v-window-restorebox):not(.v-disabled):is(:hover,:focus-visible) {
      color:${p.accent}!important
    }
    /* The shared app icon set has a two-tone palette. Leave logos and status graphics alone. */
    :is(.v-app,.v-window,.v-overlay-container) :is(img[src*="/appicons/"],.v-tabsheet-tabitemcell-app-title img.v-icon):is([src$=".svg" i],[src*=".svg?" i],[src*=".svg#" i]):not(:where(.v-app-launcher .item:hover *, .v-slot-logo *, .logo, .logo *, .v-actionbar *, .v-grid-row-selected *, .v-treegrid-row-selected *, .v-notification *, [role="status"] *)) {
      filter:url(#${appIconFilter.id})!important
    }
    :is(.v-app,.v-window,.v-overlay-container) :is(svg.v-icon,.v-icon svg,svg.icon,.icon svg,img.v-icon[src$=".svg" i]):not(:where([src*="/appicons/"],.v-tabsheet-tabitemcell-app-title *, .logo,.logo *, .v-slot-logo *, .v-app-launcher *, .v-actionbar *, .v-grid-row-selected *, .v-treegrid-row-selected *, .v-notification *, [role="status"] *, .v-button-primary *, .primary-button *, .v-button-commit *, .v-disabled *, .v-error *, .status *, .indicator *)) {
      filter:url(#${filter.id})!important
    }
    .filter-views-container :is(.v-slot-full-text-search-inner,.v-slot-add-filter):is(:hover,:focus-within),
    .filter-views-container .filter-view:is(:hover,:focus-within,.focus) :is(.dropdown .v-button,.dropdown .magnoliabutton),
    .filter-views-container .filter-view.dropdown:is(:hover,:focus-within,.focus) :is(.v-button,.magnoliabutton),
    :is(.v-grid-row-focused,.v-treegrid-row-focused)::before {border-color:${p.accent}!important}
    .filter-views-container .v-slot-full-text-search-inner:focus-within,
    .filter-views-container .filter-view.focus :is(.v-button,.magnoliabutton) {outline-color:${p.line}!important}
    .ux-focusable:focus,.v-app-launcher .item.focus-within-nav-link {outline-color:${p.accent}!important}
    :is(.v-grid-row-selected,.v-treegrid-row-selected,.v-tree8-row-selected) > :is(.v-grid-cell-focused,.v-treegrid-cell-focused,.v-tree8-cell-focused)::before {border-color:${p.onNav}!important}
    .v-tree8:focus .v-tree8-row-selected.v-tree8-row-focused::before {box-shadow:inset 0 0 0 1px ${p.onNav}!important}
    .v-app .v-tabsheet-tabitem-selected .v-caption {color:${p.link}!important}
    :is(.v-app,.v-window,.v-overlay-container,.dialog) :is(.v-button-primary,.v-button-commit,.primary-button,.v-button.commit) {
      background-color:${p.accent}!important;
      background-image:linear-gradient(to right,${p.accent},${p.deep})!important;
      color:white!important
    }
    .v-app .v-grid .v-grid-body .v-grid-row-selected > .v-grid-cell,
    .v-app .v-treegrid .v-treegrid-body .v-treegrid-row-selected > .v-treegrid-cell,
    .v-app .shell .findbarAndApplauncher .v-app-launcher .app-tile-container .item:not(.section):hover,
    .v-app .v-app-launcher .item:not(.section):hover {background-color:${p.accent}!important;color:white!important}
    :is(.v-app,.v-window,.v-overlay-container,.dialog) :is(.v-button-primary,.v-button-commit,.primary-button,.v-button.commit) :is(.v-button-caption,.v-icon),
    .v-app :is(.v-grid-row-selected,.v-treegrid-row-selected) :is(.v-label,.v-icon,.v-link,a) {color:white!important}
    :is(.v-app,.v-window) :is(.v-textfield:not(.v-textfield-findbar),.v-textarea,.v-filterselect-input):not(.v-slot-add-filter *) {background-color:${p.panel}!important;color:${p.ink}!important;accent-color:${p.accent};color-scheme:${dark?'dark':'light'}}
    :is(.v-app,.v-window) :is(.v-textfield,.v-textarea,.v-filterselect-input):not(.v-slot-add-filter *):focus-visible {outline:2px solid ${p.link};outline-offset:-2px}
    .filter-views-container .v-slot-add-filter .v-caption-add-filter .v-captiontext {color:${p.accent}!important}
    .filter-views-container .v-slot-add-filter .v-captiontext::before,
    .filter-views-container .v-slot-add-filter .v-captiontext::after {background-color:currentColor!important}
    .filter-views-container .v-slot-add-filter .add-filter :is(.v-filterselect-input,.v-filterselect-button) {background:transparent!important;color:transparent!important}
    `
  }
  let config,applied=false
  function apply(value) {
    restore()
    applied=false
    config=value
    if(!value || !/^#[0-9a-f]{6}$/i.test(value.color)) return false
    const sheets=Array.from(document.styleSheets).filter(s=>themeURL.test(s.href||''))
    if(!sheets.length && !isAdmin) return false
    const p=palette(value)
    for(const sheet of sheets){
      try{recolor(sheet.cssRules,p)}catch(e){console.warn('Magnolia Color',e.message)}
    }
    frameCss={editor:editorRules(p),search:searchRules(p)}
    style.textContent=extra(p,value.dark)+frameCss.editor+frameCss.search
    document.querySelectorAll('iframe').forEach(syncFrame)
    flood.setAttribute('flood-color',p.link)
    lightFilter.firstElementChild.setAttribute('flood-color',p.accent)
    // Magnolia app icons use red values 0 and 66. Preserve that tint and the alpha channel.
    const channels=p.accent.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255)
    tint.setAttribute('values',channels.map(c=>[1-c,0,0,0,c].join(' ')).join(' ')+' 0 0 0 1 0')
    document.body.append(svg)
    document.head.append(style)
    return applied=!!sheets.length || !!document.querySelector('.v-app')
  }
  document.addEventListener('load',event=>{
    if(frameCss && event.target.tagName==='IFRAME') syncFrame(event.target)
    if(config && event.target.tagName==='LINK' && themeURL.test(event.target.href)) apply(config)
  },true)
  chrome.storage.local.onChanged.addListener(changes=>{
    if(!changes[key]) return
    const next=changes[key].newValue
    if(!next || next.color!==config?.color || next.dark!==config?.dark) apply(next)
  })
  chrome.runtime.onMessage.addListener((msg,sender,reply)=>{
    if(msg.key!==key || msg.mode!=='theme') return
    if(!isAdmin && !Array.from(document.styleSheets).some(s=>themeURL.test(s.href||''))){
      reply({invalid:true});return
    }
    chrome.storage.local.set({[key]:msg.theme}).then(()=>{
      if(config?.color!==msg.theme.color || config?.dark!==msg.theme.dark) apply(msg.theme)
      reply({found:applied})
    },()=>reply({failed:true}))
    return true
  })
  chrome.storage.local.get(key).then(data=>{if(data[key] && !config) apply(data[key])})
})()
