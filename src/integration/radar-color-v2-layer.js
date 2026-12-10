(function expose(root, factory) {
    'use strict';
    if (typeof module !== 'undefined' && module.exports) module.exports = { createLayer: factory };
    if (root?.document && root.RadarColorV2) root.RadarColorV2Layer = factory(root, root.RadarColorV2);
}(typeof window !== 'undefined' ? window : globalThis, function createLayer(root, engine) {
    'use strict';
    const document = root.document;
    const sheets = new Set();
    const declarations = new Map();
    let preferences = engine.normalize();
    let queued = false;
    let started = false;
    const paths = new Set(('controller-guide-theme controller-guide cycle-b-carteira cycle-b-dashboard-final cycle-b-dashboard desktop-basic-monitors evaluation-retification-ui floating-ui global-competence-selector global-search global-visual-polish inventory-icon-refinement layout-responsive-2026 mobile-rendering-hotfix mobile-responsive operational-guidance operational-write-feedback painel-controlador-expressiva pendency-passive-queue prontuario-operational-ux quality-provisional school-timeline shared-interactions sidebar-prontuario-polish task-10-11-pendency-actions task-12-13-retificacoes task-9-cross-view task-9-pendencias unidentified-expense-ux view-transitions').split(' '));
    const colorsOnly = /^(?:--[\w-]+|color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|border-(?:block|inline)(?:-(?:start|end))?-color|outline(?:-color)?|(?:box|text)-shadow|fill|stroke|accent-color|caret-color|scrollbar-color|text-decoration-color|-webkit-text-fill-color|filter)$/;
    const candidate = /#[\da-f]{3,8}\b|rgba?\(/i;
    const surface = /^(?:background(?:-image|-color)?|--bg-(?:page|body|sidebar|card(?:-hover)?|input|header|gradient|hover)|--(?:polish-)?surface(?:-[\w-]+)?)$/;
    function owns(sheet) {
        if (!sheet.href) return false;
        const u = new URL(sheet.href, root.location.href);
        if (u.origin !== root.location.origin) return false;
        const name = u.pathname.match(/\/src\/styles\/([\w-]+)\.css$/);
        return /\/styles\.css$/.test(u.pathname) || !!(name && paths.has(name[1]));
    }
    function collect(style) {
        const entries=[];
        for (const key of Array.from(style)) {
            if (!colorsOnly.test(key)) continue;
            const value=style.getPropertyValue(key);
            if (!candidate.test(value) || /\burl\s*\(/i.test(value)) continue;
            entries.push({key,value,applied:value,priority:style.getPropertyPriority(key),role:surface.test(key)?'surface':'color'});
        }
        if(entries.length)declarations.set(style,entries);
    }
    function walk(rules) {
        for(const rule of rules) {
            if (rule.style && !declarations.has(rule.style)) collect(rule.style);
            if (rule.cssRules) walk(rule.cssRules);
        }
    }
    function scan() {
        for(const sheet of Array.from(document.styleSheets)) {
            if (sheets.has(sheet) || !owns(sheet)) continue;
            try {walk(sheet.cssRules);sheets.add(sheet);} catch (_error) { /* Sheet not ready or not accessible. */ }
        }
    }
    function apply() {
        scan();
        let changed=0;
        for (const [style,entries] of declarations) for(const entry of entries) {
            const next=engine.transform(entry.value,preferences,entry.role);
            // The default leaves every original declaration untouched.
            if(entry.applied!==next) {
                style.setProperty(entry.key,next,entry.priority);
                entry.applied=next;
                changed++;
            }
        }
        return changed;
    }
    function schedule() {
        if(queued)return;
        queued=true;
        root.requestAnimationFrame(()=>{queued=false;apply();});
    }
    function install() {
        if(started)return true;
        started=true;
        const observer=new root.MutationObserver(schedule);
        observer.observe(document.head,{childList:true});
        document.addEventListener('load',event=>{
            if(event.target?.tagName==='LINK')schedule();
        },true);
        return true;
    }
    function setPreferences(input) {
        preferences=engine.normalize(input);
        return apply();
    }
    return Object.freeze({install,setPreferences,refresh:apply,getCoverage:()=>({sheets:sheets.size,declarations:declarations.size,properties:[...declarations.values()].reduce((n,x)=>n+x.length,0)})});
}));
