(function expose(root, factory) {
    'use strict';
    const api = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    if (root?.document) root.RadarColorV2 = api;
}(typeof window !== 'undefined' ? window : globalThis, function createEngine() {
    'use strict';
    // V2 anchors and additional proposals for the synthetic V3 Preview.
    const PRESETS = Object.freeze([
        { id: 'original', label: 'Original RADAR', color: '#7c3aed' },
        { id: 'lavender', label: 'Lavanda luminosa', color: '#7352ad' },
        { id: 'amethyst', label: 'Ametista', color: '#8e35ac' },
        { id: 'deep', label: 'Roxo profundo', color: '#4c287e' },
        { id: 'indigo', label: 'Indigo violaceo', color: '#4f46c9' },
        { id: 'orchid', label: 'Orquidea', color: '#a21caf' },
        { id: 'blue-lilac', label: 'Lilás azulado', color: '#636fba', experimental: true },
        { id: 'imperial-violet', label: 'Violeta imperial', color: '#4b27b4', experimental: true },
        { id: 'mauve', label: 'Roxo malva', color: '#965a83', experimental: true }
    ].map(Object.freeze));
    const DEFAULTS = Object.freeze({ accent: 'original', temperature: 0, density: 'comfortable', textSize: 'standard' });
    const TEMPERATURE_LIMIT = 100;
    const LEGACY_TEMPERATURES = new Map([['cool', -TEMPERATURE_LIMIT], ['warm', TEMPERATURE_LIMIT]]);
    const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
    const angle = x => ((x % 360) + 360) % 360;
    const hueDelta = (a, b) => angle(a - b + 180) - 180;
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const hex = channels => '#' + channels.map(c => Math.round(clamp(c) * 255).toString(16).padStart(2, '0')).join('');
    const linear = x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
    const encoded = x => x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055;
    function toLch(color) {
        const [r,g,b] = rgb(color).map(linear);
        const l = Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
        const m = Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
        const s = Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
        const L=.2104542553*l+.793617785*m-.0040720468*s;
        const a=1.9779984951*l-2.428592205*m+.4505937099*s;
        const v=.0259040371*l+.7827717662*m-.808675766*s;
        return {l:L,c:Math.hypot(a,v),h:angle(Math.atan2(v,a)*180/Math.PI)};
    }
    function linearRgb(p) {
        const h=p.h*Math.PI/180,a=p.c*Math.cos(h),b=p.c*Math.sin(h);
        const l=(p.l+.3963377774*a+.2158037573*b)**3;
        const m=(p.l-.1055613458*a-.0638541728*b)**3;
        const s=(p.l-.0894841775*a-1.291485548*b)**3;
        return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s];
    }
    function fromLch(p) {
        p={l:clamp(p.l),c:Math.max(0,p.c),h:angle(p.h)};
        const valid=q=>linearRgb(q).every(x=>x>=-1e-6&&x<=1+1e-6);
        if (!valid(p)) {
            let lo=0,hi=p.c;
            for(let i=0;i<24;i++) {const c=(lo+hi)/2;if(valid({...p,c}))lo=c;else hi=c;}
            p.c=lo;
        }
        return hex(linearRgb(p).map(encoded));
    }
    const luminance=color=>{const [r,g,b]=rgb(color).map(linear);return .2126*r+.7152*g+.0722*b;};
    function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
    function distance(a,b){const coords=x=>{const p=toLch(x),h=p.h*Math.PI/180;return [p.l,p.c*Math.cos(h),p.c*Math.sin(h)];};const x=coords(a),y=coords(b);return Math.hypot(...x.map((v,i)=>v-y[i]));}
    function normalize(input={}) {
        const value = input && typeof input === 'object' ? input : {};
        let temperature = LEGACY_TEMPERATURES.get(value.tone) ?? 0;
        if (Object.hasOwn(value, 'temperature')) {
            temperature = Number.isFinite(value.temperature)
                ? Math.round(clamp(value.temperature, -TEMPERATURE_LIMIT, TEMPERATURE_LIMIT)) || 0
                : 0;
        }
        return {
            accent: PRESETS.some(preset => preset.id === value.accent) ? value.accent : DEFAULTS.accent,
            temperature,
            density: value.density === 'compact' ? 'compact' : DEFAULTS.density,
            textSize: value.textSize === 'large' ? 'large' : DEFAULTS.textSize,
            ...(['integrated', 'expressive'].includes(value.composition) ? { composition: value.composition } : {})
        };
    }
    // Explicit source inventory; unclassified literals are never recolored.
    const brand = new Set(('7c3aed 5b21b6 6335b5 6d28d9 9d7dfc 4c1d95 a78bfa c4b5fd 252133 58347f 8b5cf6 352050 120e22 d8b4fe 151022 686477 21162f 301e4c 4a217d 211936 f3efff 171226 201a30 100c1e b49dfd 2d2736 191328 b3adbc 3f176f 511b8d 65596f ddd6fe ede9fe 1a142b f7f5fd 6d3ef7 5e566d 403848 51485f f7f3ff c5b4ff 211935 341f56 261a35 20142f f5f1fa 5f546f f8f4fd eee6fb f2ebfb 8b3fc0 2a0f5f 201044 160b35 1c0c3c f5f1fe 3a2d57 221938 e4def7 231b38 2d1c48 f1ecf9 6b607e 0a0712 161126 211a38 151026 9f9aa8 1c162b 05030a faf8ff f5f1ff 41374f 453d54 6b6475 f8f5ff 4f485d f7f2ff 6c36a8 554d62 f6f2ff 675a78 eeeaf5 726b7d 5420a5 ece5ff a09aaa 51495e 383042 352d42 201832 1b142b e7e2ee 19112d 140c20 2b1b43 bdb3cc ddd6e8 f6f3fb f3eef9 6e637d 43156f ede4fb 796d88 81758f 70657f f7f3fc f0eaf8 534762 d8c7f3 35134f 655a72 43364f 655a73 f4eefb f0e8fb b9a6d2 5f526d 685d74 7857a8 664b91 eee9f5 654696 f4eafd 7b2fb2 7b34df 3e165f f5e9ff bca0ff e4d5ff 1d0831 5f536c 725987 5d5269 f6f0fb 75687f f4effa 35273f f5f0f9 5d5069 30253b f9f5fc 25192f 6b6076 eee5fa 655a71 675977 62576e f7f1fb f4ecfa 261830 faf7ff f1e9fb 2d1f38 62566c 2b1e36 35104f 331166 0d061f 4f465f f8f7fc faf9fd f5f3f7 f7f8fb faf8fd fefcff fdfcff f4f2f7 fbf9ff fbfaff f1eef4').split(' ').map(x=>'#'+x));
    const surfaces = new Set(('ffffff f8f7fc f6f3fb faf9fd f5f3f7 f7f8fb faf8fd fefcff fdfcff f4f2f7 fbf9ff fbfaff f1eef4 f1ecf9 f3eef9 f5f1fa f8f4fd f7f3fc f0eaf8 f7f5fd f3efff 0a0712 100c1e 161126 211a38 151026 171226 211936 1b142b 1c162b 191328 211935').split(' ').map(x=>'#'+x));
    const semantic = [
        {colors:'047857 10b981 ecf9f5 087a49 066a41 15803d 6ee7b7 edf9f2 217346 185c37 34d399 a7f3d0 e6f6ee 8bb8a0',pairs:[['#047857','#ecf9f5'],['#087a49','#edf9f2']]},
        {colors:'b91c1c ef4444 f87171 fca5a5 b4232c fecaca fef0f0 fff1f2 fff0f1 9f1239',pairs:[['#b91c1c','#fef0f0'],['#b4232c','#fff1f2']]},
        {colors:'92400e d97706 f59e0b fcf4eb fff1df bd6506 b45309 fff7e6 fbbf24 fde68a',pairs:[['#92400e','#fcf4eb']]},
        {colors:'2563eb 1d4ed8 60a5fa 3b82f6 eaf2ff 4257a6 eef1ff edf4ff 2054b3',pairs:[['#2563eb','#eaf2ff'],['#1d4ed8','#eaf2ff']]}
    ];
    const reference=toLch(PRESETS[0].color);
    const compiledAccents = null;
    const caches=new Map();
    function palette(accent) {
        if(caches.has(accent)) return caches.get(accent);
        const compiled = compiledAccents?.[accent];
        if (compiled) {
            const colors = new Map(Object.entries(compiled));
            caches.set(accent, colors);
            return colors;
        }
        const preset=PRESETS.find(p=>p.id===accent)||PRESETS[0], target=toLch(preset.color), dh=hueDelta(target.h,reference.h), dl=target.l-reference.l;
        const map=new Map();
        if(preset.id!=='original') {
            for(const color of brand) {
                const p=toLch(color), weight=Math.max(.15,1-Math.abs(p.l-reference.l)*1.7);
                const cScale=clamp(target.c/reference.c,.92,1.18);
                let next=fromLch({l:p.l+dl*weight,h:p.h+dh,c:p.c*cScale});
                if(color===PRESETS[0].color && contrast(preset.color,'#ffffff')>=4.5) {map.set(color,preset.color);continue;}
                // Preserve contrast classes against canonical light/dark surfaces.
                const light='#ffffff',dark='#0a0712';
                const valid=c=>[light,dark].every(bg=>{const before=contrast(color,bg);return contrast(c,bg)+.015>=(before>=4.5?4.5:before>=3?3:1);});
                if(!valid(next)) {
                    for(let i=1;i<=20;i++) {const q=fromLch({l:p.l+dl*weight*(1-i/20),h:p.h+dh,c:p.c*cScale});if(valid(q)){next=q;break;}}
                    if(!valid(next))next=color;
                }
                map.set(color,next);
            }
            for(const family of semantic) {
                const colors=family.colors.split(' ').map(x=>'#'+x), rotation=clamp(dh*.25,-8,8);
                for(let f=1;f>=0;f-=.125) {
                    const proposed=new Map(colors.map(color=>{
                        const p=toLch(color);let candidate=color;
                        for(const shift of [0,-.005,.005,-.01,.01,-.02,.02]) {
                            const q=fromLch({l:p.l+shift,c:p.c*(1+.06*f),h:p.h+rotation*f});
                            if(toLch(q).c>=p.c-.002&&Math.abs(luminance(q)-luminance(color))<=.012){candidate=q;break;}
                        }
                        return [color,candidate];
                    }));
                    if(family.pairs.every(([fg,bg])=>contrast(proposed.get(fg)||fg,proposed.get(bg)||bg)>=Math.max(4.5,contrast(fg,bg)-.045))) {for(const [k,v] of proposed)map.set(k,v);break;}
                }
            }
        }
        caches.set(accent,map);return map;
    }
    // These tables are built from the same color inventory and contrast rules
    // as transform(). A published Preview calculates them once at build time.
    function createAccentTable() {
        return Object.fromEntries(PRESETS.map(({ id }) => [id, Object.fromEntries(palette(id))]));
    }

    const semanticColors = new Set(semantic.flatMap(family => family.colors.split(' ').map(color => '#' + color)));
    function hasAccent(color) { return brand.has(color) || semanticColors.has(color); }
    function hasTemperature(color) { return surfaces.has(color); }
    function resolveAccent(color, accent) {
        return palette(accent).get(color) || color;
    }

    let cachedTemperature = 0;
    const temperedSurfaces = new Map();

    function mixSurface(base, target, weight) {
        const interpolate = (from, to) => from + (to - from) * weight;
        const l = interpolate(base.l, target.l);
        if (base.c >= 0.01) {
            return {
                l,
                c: interpolate(base.c, target.c),
                h: base.h + hueDelta(target.h, base.h) * weight
            };
        }
        // Near a neutral, mix the OKLab axes because hue alone is unstable.
        const baseHue = base.h * Math.PI / 180;
        const targetHue = target.h * Math.PI / 180;
        const a = interpolate(base.c * Math.cos(baseHue), target.c * Math.cos(targetHue));
        const b = interpolate(base.c * Math.sin(baseHue), target.c * Math.sin(targetHue));
        return { l, c: Math.hypot(a, b), h: Math.atan2(b, a) * 180 / Math.PI };
    }

    function temperedColor(baseColor, temperature) {
        if (temperature !== cachedTemperature) {
            temperedSurfaces.clear();
            cachedTemperature = temperature;
        }
        if (!temperedSurfaces.has(baseColor)) {
            const base = toLch(baseColor);
            const target = {
                l: Math.max(0, base.l - 0.017),
                c: base.l < 0.4 ? Math.max(0.018, base.c) : clamp(base.c * 0.7 + 0.012, 0.018, 0.032),
                h: temperature > 0 ? 338 : 255
            };
            temperedSurfaces.set(baseColor, fromLch(mixSurface(base, target, Math.abs(temperature) / TEMPERATURE_LIMIT)));
        }
        return temperedSurfaces.get(baseColor);
    }

    function rewriteColors(value, replace) {
        if (typeof value !== 'string' || /\burl\s*\(/i.test(value)) return value;
        return value.replace(/#[\da-f]{8}\b|#[\da-f]{6}\b|#[\da-f]{4}\b|#[\da-f]{3}\b|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:\d+(?:\.\d+)?|\.\d+))?\s*\)/gi, token=>{
            let original,alpha='',channels;
            if(token[0]==='#') {
                let raw=token.slice(1).toLowerCase();if(raw.length===3||raw.length===4)raw=[...raw].map(x=>x+x).join('');
                original='#'+raw.slice(0,6);alpha=raw.slice(6);
            } else {
                channels=token.match(/\d+(?:\.\d+)?|\.\d+/g);if(channels.slice(0,3).some(x=>+x>255))return token;
                original=hex(channels.slice(0,3).map(x=>+x/255));
            }
            return replace({ token, original, alpha, channels });
        });
    }

    function formatColor(source, next) {
        if (next === source.original) return source.token;
        if (!source.channels) return next + source.alpha;
        const parts = rgb(next).map(x => Math.round(x * 255)).join(', ');
        return source.channels.length === 4 ? `rgba(${parts}, ${source.channels[3]})` : `rgb(${parts})`;
    }

    function transform(value, input = {}, role = 'color') {
        const { accent, temperature } = normalize(input);
        const tint = role === 'surface' && temperature !== 0;
        if (accent === 'original' && !tint) return value;
        const paletteColors = palette(accent);
        return rewriteColors(value, source => {
            const baseColor = paletteColors.get(source.original) || source.original;
            const next = tint && surfaces.has(source.original) ? temperedColor(baseColor, temperature) : baseColor;
            return formatColor(source, next);
        });
    }

    function bindTemperature(value, accent, registerColor) {
        const paletteColors = palette(accent);
        return rewriteColors(value, source => {
            const baseColor = paletteColors.get(source.original) || source.original;
            if (!surfaces.has(source.original)) return formatColor(source, baseColor);
            const channels = `var(${registerColor(baseColor)})`;
            const alpha = source.channels?.[3] ?? (source.alpha ? parseInt(source.alpha, 16) / 255 : null);
            return alpha === null ? `rgb(${channels})` : `rgba(${channels}, ${alpha})`;
        });
    }

    function temperatureChannels(baseColor, temperature) {
        return rgb(temperedColor(baseColor, temperature)).map(channel => Math.round(channel * 255)).join(', ');
    }

    return Object.freeze({PRESETS,DEFAULTS,TEMPERATURE_LIMIT,normalize,toLch,fromLch,contrast,distance,transform,bindTemperature,temperatureChannels,compileColors:rewriteColors,formatColor,createAccentTable,hasAccent,hasTemperature,resolveAccent});
}));
