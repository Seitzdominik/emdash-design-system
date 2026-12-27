/**
 * Stile des Admin-Bereichs. Nutzt die Kumo-Variablen des EmDash-Admins (hell/dunkel),
 * mit neutralen Rückfallwerten. Alle Klassen tragen das Präfix „dsa-“.
 * Aufbau: Kopfzeile · Navigation links · Editor · Vorschau rechts (ein-/ausblendbar).
 */
export const ADMIN_CSS = `
.dsa{--dsa-bg:var(--color-kumo-base,#fff);--dsa-elev:var(--color-kumo-elevated,#fafafa);--dsa-line:var(--color-kumo-line,#e5e5e5);
--dsa-text:var(--text-color-kumo-default,#171717);--dsa-sub:var(--text-color-kumo-subtle,#6b6b6b);--dsa-brand:var(--color-kumo-brand,#2563eb);
--dsa-danger:var(--text-color-kumo-danger,#dc2626);--dsa-warn:var(--color-kumo-warning,#d97706);--dsa-ok:var(--color-kumo-success,#16a34a);
--dsa-fill:var(--color-kumo-fill,#f4f4f5);--dsa-tint:color-mix(in srgb,var(--dsa-brand) 9%,transparent);--dsa-r:8px;
color:var(--dsa-text);font-size:14px;line-height:1.45;container:dsa/inline-size}
.dsa *{box-sizing:border-box}
.dsa h2{font-size:22px;font-weight:700;margin:0;letter-spacing:-.01em}
.dsa h3{font-size:15px;font-weight:600;margin:0}
.dsa h4{font-size:13px;font-weight:600;margin:0;color:var(--dsa-sub);text-transform:uppercase;letter-spacing:.04em}
.dsa code{font-family:ui-monospace,Menlo,Consolas,monospace}

/* Kopfzeile */
/* EmDash-Scrollbereich hat 24px Innenabstand (p-6): Kopfzeile darüber ziehen, damit beim Scrollen nichts durchblitzt */
.dsa-head{position:sticky;top:-24px;z-index:5;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;
margin:-24px -24px 16px;padding:36px 24px 14px;background:var(--dsa-elev);border-bottom:1px solid var(--dsa-line)}
.dsa-head p{margin:2px 0 0;color:var(--dsa-sub);font-size:13px}
.dsa-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dsa-status{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:var(--dsa-sub)}
.dsa-status::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--dsa-ok)}
.dsa-status--dirty{color:var(--dsa-text);font-weight:500}
.dsa-status--dirty::before{background:var(--dsa-warn)}

/* Knöpfe */
.dsa-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:6px 14px;border-radius:var(--dsa-r);border:1px solid var(--dsa-line);
background:var(--dsa-bg);color:var(--dsa-text);font:inherit;font-weight:500;cursor:pointer;white-space:nowrap}
.dsa-btn:hover:not(:disabled){background:var(--dsa-fill)}
.dsa-btn:disabled{opacity:.45;cursor:not-allowed}
.dsa-btn--primary{background:var(--dsa-brand);border-color:var(--dsa-brand);color:#fff;min-width:110px}
.dsa-btn--primary:hover:not(:disabled){background:var(--dsa-brand);filter:brightness(1.08)}
.dsa-btn--danger{color:var(--dsa-danger)}
.dsa-btn--ghost{border-color:transparent;background:transparent;color:var(--dsa-sub)}
.dsa-btn--ghost:hover:not(:disabled){color:var(--dsa-text)}
.dsa-btn--sm{min-height:30px;padding:3px 10px;font-size:13px}
.dsa-btn--icon{min-height:30px;width:30px;padding:0}
.dsa-btn.is-on{background:var(--dsa-fill)}
.dsa-badge{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;font-size:11px;font-weight:600;line-height:18px;text-align:center;background:var(--dsa-warn);color:#fff}

/* Raster: Navigation · Editor · Vorschau */
.dsa-shell{display:grid;grid-template-columns:180px minmax(0,1fr);gap:24px;align-items:start}
.dsa-shell--preview{grid-template-columns:180px minmax(0,1fr) minmax(330px,32%)}
@container dsa (max-width:1180px){.dsa-shell--preview{grid-template-columns:minmax(0,1fr) minmax(320px,38%)}.dsa-shell--preview .dsa-nav{grid-column:1/-1;position:static;flex-direction:row;flex-wrap:wrap}.dsa-shell--preview .dsa-nav button{width:auto}.dsa-shell--preview .dsa-nav__sep{display:none}}
.dsa-nav{position:sticky;top:88px;display:flex;flex-direction:column;gap:2px}
.dsa-nav__sep{height:1px;background:var(--dsa-line);margin:10px 4px}
.dsa-nav button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 12px;border:0;border-radius:9px;background:none;
font:inherit;color:var(--dsa-sub);cursor:pointer;text-align:left}
.dsa-nav button:hover{color:var(--dsa-text);background:var(--dsa-fill)}
.dsa-nav button[aria-current=page]{color:var(--dsa-text);background:var(--dsa-fill);font-weight:600}
.dsa-nav svg{width:18px;height:18px;flex:none}
.dsa-nav .dsa-badge{margin-left:auto}
.dsa-main{display:flex;flex-direction:column;gap:16px;min-width:0;container:dsamain/inline-size}
.dsa-pagehead{margin:2px 0 2px}
.dsa-pagehead h2{font-size:20px}
.dsa-pagehead p{margin:4px 0 0;color:var(--dsa-sub)}

/* Karten */
.dsa-card{border:1px solid var(--dsa-line);border-radius:12px;background:var(--dsa-bg);padding:20px}
.dsa-card--flush{padding:0;overflow:hidden}
.dsa-card--flush>.dsa-card__head{padding:16px 20px 12px;margin:0}
.dsa-card__head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px}
.dsa-intro{margin:3px 0 0;color:var(--dsa-sub);font-size:13px;max-width:70ch}
.dsa-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px 16px}
.dsa-grid--2{grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
.dsa-field{display:flex;flex-direction:column;gap:6px;min-width:0}
.dsa-field--wide{grid-column:1/-1}
.dsa-label{font-size:13px;font-weight:500;color:var(--dsa-sub)}
.dsa-help{margin:0;font-size:12px;color:var(--dsa-sub);display:block;line-height:1.4}
.dsa-error{margin:0;font-size:12px;color:var(--dsa-danger)}
.dsa-stack{display:flex;flex-direction:column;gap:14px}

/* Eingaben */
.dsa-input{height:36px;padding:0 10px;border:1px solid var(--dsa-line);border-radius:var(--dsa-r);background:var(--dsa-bg);color:var(--dsa-text);font:inherit;min-width:0;width:100%}
.dsa-input:hover{border-color:color-mix(in srgb,var(--dsa-text) 25%,var(--dsa-line))}
.dsa-input:focus{outline:2px solid var(--dsa-brand);outline-offset:-1px;border-color:transparent}
.dsa-input.is-invalid,.dsa-field--error .dsa-input{border-color:var(--dsa-danger)}
.dsa-select{padding-right:6px;cursor:pointer}
.dsa-mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px}
.dsa-num{position:relative;display:inline-flex;align-items:center;width:100%}
.dsa-num .dsa-input{width:100%;padding-right:62px;font-variant-numeric:tabular-nums}
.dsa-unit{position:absolute;right:34px;font-size:12px;color:var(--dsa-sub);pointer-events:none}
.dsa-stepper{position:absolute;right:4px;top:4px;bottom:4px;display:flex;flex-direction:column;width:22px;border-radius:5px;overflow:hidden;background:var(--dsa-fill)}
.dsa-stepper button{flex:1;border:0;background:none;color:var(--dsa-sub);font-size:12px;line-height:1;padding:0;cursor:pointer}
.dsa-stepper button:hover{background:var(--dsa-tint);color:var(--dsa-text)}
.dsa-color{display:flex;gap:8px;align-items:center;width:100%}
.dsa-swatchpick{position:relative;display:inline-block;flex:none;border-radius:var(--dsa-r);box-shadow:inset 0 0 0 1px rgb(0 0 0/.14),0 0 0 1px var(--dsa-line);cursor:pointer}
.dsa-swatchpick--md{width:56px;height:36px}
.dsa-swatchpick--sm{width:36px;height:36px}
.dsa-swatchpick input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}
.dsa-swatchpick:focus-within{outline:2px solid var(--dsa-brand);outline-offset:2px}
.dsa-colortext{width:118px;flex:none}

/* Schalter */
.dsa-toggle{display:flex;gap:12px;align-items:flex-start}
.dsa-toggle label{display:flex;flex-direction:column;gap:2px;cursor:pointer}
.dsa-toggle__title{font-weight:600}
.dsa-toggle--boxed{padding:14px 16px;border:1px solid var(--dsa-line);border-radius:10px;background:var(--dsa-elev)}
.dsa-switch{appearance:none;-webkit-appearance:none;flex:none;width:38px;height:22px;margin:0;border-radius:11px;background:color-mix(in srgb,var(--dsa-text) 22%,transparent);
position:relative;cursor:pointer;transition:background .15s}
.dsa-switch::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgb(0 0 0/.25);transition:transform .15s}
.dsa-switch:checked{background:var(--dsa-brand)}
.dsa-switch:checked::after{transform:translateX(16px)}
.dsa-switch:focus-visible{outline:2px solid var(--dsa-brand);outline-offset:2px}

/* Segmente */
.dsa-seg{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:var(--dsa-fill);max-width:100%;flex-wrap:wrap}
.dsa-seg--full{display:flex}
.dsa-seg--full button{flex:1}
.dsa-seg button{border:0;border-radius:7px;background:none;color:var(--dsa-sub);padding:5px 12px;min-height:30px;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
.dsa-seg button:hover{color:var(--dsa-text)}
.dsa-seg button.is-active{background:var(--dsa-bg);color:var(--dsa-text);font-weight:600;box-shadow:0 1px 2px rgb(0 0 0/.1),0 0 0 1px rgb(0 0 0/.04)}

/* Weitere Einstellungen */
.dsa-more{border-top:1px solid var(--dsa-line);margin-top:16px;padding-top:12px}
.dsa-more summary{cursor:pointer;font-size:13px;font-weight:500;color:var(--dsa-sub);list-style:none;display:flex;align-items:center;gap:6px}
.dsa-more summary::-webkit-details-marker{display:none}
.dsa-more summary::before{content:"›";display:inline-block;transition:transform .15s;font-size:16px;line-height:1}
.dsa-more[open] summary::before{transform:rotate(90deg)}
.dsa-more summary:hover{color:var(--dsa-text)}
.dsa-more__body{padding-top:14px}

/* Meldungen */
.dsa-msg{border-radius:10px;padding:10px 14px;font-size:13px;border:1px solid}
.dsa-msg ul{margin:6px 0 0;padding-left:18px}
.dsa-msg--error{border-color:color-mix(in srgb,var(--dsa-danger) 40%,transparent);background:color-mix(in srgb,var(--dsa-danger) 7%,transparent)}
.dsa-msg--warn{border-color:color-mix(in srgb,var(--dsa-warn) 45%,transparent);background:color-mix(in srgb,var(--dsa-warn) 8%,transparent)}
.dsa-msg--ok{border-color:color-mix(in srgb,var(--dsa-ok) 40%,transparent);background:color-mix(in srgb,var(--dsa-ok) 7%,transparent)}

/* Vorschlag der KI */
.dsa-proposal{border-color:var(--dsa-brand)}
.dsa-proposal .dsa-card__head{flex-wrap:wrap}
.dsa-proposal__note{margin:0;max-width:70ch;white-space:pre-line;overflow-wrap:anywhere}
.dsa-chip.dsa-chip--warn{background:color-mix(in srgb,var(--dsa-warn) 16%,transparent);color:var(--dsa-text)}
.dsa-diff{display:flex;flex-direction:column;gap:16px}
.dsa-diff ul{list-style:none;margin:6px 0 0;padding:0}
.dsa-diff li{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:4px 16px;align-items:center;padding:8px 0;border-top:1px solid color-mix(in srgb,var(--dsa-line) 60%,transparent)}
.dsa-diff li:first-child{border-top:0}
@container dsamain (max-width:560px){.dsa-diff li{grid-template-columns:minmax(0,1fr)}}
.dsa-diff__label{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-weight:500}
.dsa-diff__change{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;font-variant-numeric:tabular-nums}
.dsa-diff__value{display:inline-flex;gap:6px;align-items:center;overflow-wrap:anywhere}
.dsa-diff__swatch{flex:none;width:18px;height:18px;border-radius:5px;box-shadow:inset 0 0 0 1px rgb(0 0 0/.14),0 0 0 1px var(--dsa-line)}
.dsa-diff__none{color:var(--dsa-sub)}

/* Farbschema-Auswahl */
.dsa-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@container dsamain (max-width:560px){.dsa-modes{grid-template-columns:1fr}}
.dsa-mode{display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--dsa-line);border-radius:10px;background:var(--dsa-bg);cursor:pointer;text-align:left;font:inherit;color:inherit}
.dsa-mode:hover{border-color:color-mix(in srgb,var(--dsa-text) 30%,var(--dsa-line))}
.dsa-mode[aria-checked=true]{border-color:var(--dsa-brand);box-shadow:0 0 0 1px var(--dsa-brand);background:var(--dsa-tint)}
.dsa-mode__pic{display:flex;height:44px;border-radius:7px;overflow:hidden;box-shadow:inset 0 0 0 1px rgb(0 0 0/.1)}
.dsa-mode__pic span{flex:1;display:flex;flex-direction:column;justify-content:center;gap:4px;padding:0 10px}
.dsa-mode__pic i{display:block;height:4px;border-radius:2px;background:currentColor;opacity:.75}
.dsa-mode__pic i+i{width:60%;opacity:.4}
.dsa-mode strong{font-size:14px}
.dsa-mode small{color:var(--dsa-sub);font-size:12px;line-height:1.35}

/* Farbgruppen und -zeilen */
.dsa-cgroup+.dsa-cgroup{border-top:1px solid var(--dsa-line)}
.dsa-cgroup__head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 20px 6px}
.dsa-crow{border-top:1px solid color-mix(in srgb,var(--dsa-line) 60%,transparent)}
.dsa-cgroup__head+.dsa-crow{border-top:0}
.dsa-crow__head{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto auto;gap:14px;align-items:center;padding:10px 20px;cursor:pointer}
.dsa-crow__head:hover{background:var(--dsa-elev)}
.dsa-crow.is-open .dsa-crow__head{background:var(--dsa-elev)}
.dsa-crow__name{min-width:0}
.dsa-crow__title{display:flex;gap:6px;align-items:center;flex-wrap:wrap;min-width:0}
.dsa-crow__name strong{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.dsa-crow__name code{font-size:12px;color:var(--dsa-sub)}
.dsa-crow__dark{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dsa-sub);white-space:nowrap}
.dsa-crow__dark .dsa-dot{width:18px;height:18px;border-radius:5px;box-shadow:inset 0 0 0 1px rgb(255 255 255/.15),0 0 0 1px rgb(0 0 0/.12)}
.dsa-chev{width:28px;height:28px;display:grid;place-items:center;color:var(--dsa-sub);transition:transform .15s}
.dsa-crow.is-open .dsa-chev{transform:rotate(180deg)}
.dsa-crow__body{padding:4px 20px 20px;background:var(--dsa-elev)}
.dsa-crow__body .dsa-input{background:var(--dsa-bg)}
.dsa-chip{font-size:11px;padding:2px 8px;border-radius:10px;background:var(--dsa-fill);color:var(--dsa-sub);white-space:nowrap}
.dsa-chip--brand{background:var(--dsa-tint);color:var(--dsa-text)}
.dsa-ramp{display:flex;height:22px;border-radius:6px;overflow:hidden;margin-top:6px;box-shadow:inset 0 0 0 1px rgb(0 0 0/.08)}
.dsa-ramp span{flex:1}
@container dsamain (max-width:620px){.dsa-crow__head{grid-template-columns:auto minmax(0,1fr) auto}.dsa-crow__dark,.dsa-crow .dsa-colortext{display:none}}

/* Rollen */
.dsa-roles{display:flex;flex-direction:column}
.dsa-role{display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,260px);gap:16px;align-items:center;padding:10px 0;border-top:1px solid color-mix(in srgb,var(--dsa-line) 60%,transparent)}
.dsa-role:first-child{border-top:0;padding-top:0}
.dsa-role strong{display:block;font-weight:600}
.dsa-role__pick{display:flex;gap:8px;align-items:center}
.dsa-role__pick .dsa-dot{width:28px;height:28px;border-radius:7px;flex:none;box-shadow:inset 0 0 0 1px rgb(0 0 0/.12),0 0 0 1px var(--dsa-line)}

/* Kontrast */
.dsa-contrast{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.dsa-contrast li{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:7px 0;border-top:1px solid color-mix(in srgb,var(--dsa-line) 60%,transparent);font-size:13px}
.dsa-contrast li:first-child{border-top:0}
.dsa-contrast__aa{width:44px;height:26px;display:grid;place-items:center;border-radius:6px;font-weight:700;font-size:12px;box-shadow:inset 0 0 0 1px rgb(0 0 0/.1)}
.dsa-contrast__ratio{font-variant-numeric:tabular-nums;min-width:90px;text-align:right}
.dsa-dot{display:inline-block;width:9px;height:9px;border-radius:50%;flex:none}
.dsa-pass{color:var(--dsa-ok);font-weight:600}
.dsa-fail{color:var(--dsa-danger);font-weight:600}

/* Skalen (Größen / Abstände) */
.dsa-scale{display:grid;grid-template-columns:230px minmax(0,1fr);gap:0;align-items:stretch}
@container dsamain (max-width:640px){.dsa-scale{grid-template-columns:1fr}}
.dsa-scale__settings{padding:20px;border-right:1px solid var(--dsa-line);background:var(--dsa-elev);display:flex;flex-direction:column;gap:14px}
.dsa-scale__settings .dsa-input{background:var(--dsa-bg)}
.dsa-scale__settings h4{margin-top:4px}
.dsa-scale__list{display:flex;flex-direction:column;min-width:0}
.dsa-scale__add{display:flex;justify-content:center;gap:6px;padding:8px}
.dsa-step{display:grid;grid-template-columns:96px 74px minmax(0,1fr);gap:14px;align-items:center;padding:10px 20px;border-top:1px solid color-mix(in srgb,var(--dsa-line) 60%,transparent);position:relative}
.dsa-step code{font-size:13px;color:var(--dsa-sub)}
.dsa-step__px{display:flex;flex-direction:column;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsa-sub);line-height:1.5}
.dsa-step__px b{color:var(--dsa-text);font-weight:600}
.dsa-step--base{background:var(--dsa-tint)}
.dsa-step--base::before{content:"Base";position:absolute;left:20px;top:-1px;transform:translateY(-50%);font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;
background:var(--dsa-brand);color:#fff;padding:1px 6px;border-radius:5px}
.dsa-step--warn .dsa-step__px span:first-child{color:var(--dsa-warn)}
.dsa-sample{white-space:nowrap;overflow:hidden;text-overflow:clip;line-height:1.15;min-width:0;-webkit-mask-image:linear-gradient(90deg,#000 85%,transparent)}
.dsa-sample small{display:block;font-size:12px;color:var(--dsa-sub);font-family:inherit;line-height:1.3;margin-bottom:2px}
.dsa-bars{display:flex;flex-direction:column;gap:4px}
.dsa-bars span{display:block;height:10px;border-radius:3px;background:var(--dsa-brand);min-width:2px}
.dsa-bars span:first-child{opacity:.45}

/* Überschriften-Zuordnung */
.dsa-hmap{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.dsa-hmap__item{display:flex;flex-direction:column;gap:6px;padding:10px;border:1px solid var(--dsa-line);border-radius:10px}
.dsa-hmap__item b{font-size:13px}

/* Schriften */
.dsa-fontsample{padding:16px 18px;border-radius:10px;background:var(--dsa-elev);border:1px solid color-mix(in srgb,var(--dsa-line) 60%,transparent);margin-bottom:16px;overflow:hidden}
.dsa-fontsample__big{font-size:34px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsa-fontsample__text{margin-top:6px;font-size:15px;color:var(--dsa-sub)}
.dsa-upload{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;align-items:end}
.dsa-list{list-style:none;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.dsa-list li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border:1px solid var(--dsa-line);border-radius:9px}

/* Rundungen */
.dsa-tiles{display:flex;flex-wrap:wrap;gap:8px}
.dsa-tile{display:flex;flex-direction:column;align-items:center;gap:6px;width:92px;padding:10px 6px 8px;border:1px solid var(--dsa-line);border-radius:10px;background:var(--dsa-bg);cursor:pointer;font:inherit;font-size:12px;color:var(--dsa-sub)}
.dsa-tile:hover{border-color:color-mix(in srgb,var(--dsa-text) 30%,var(--dsa-line))}
.dsa-tile[aria-checked=true]{border-color:var(--dsa-brand);box-shadow:0 0 0 1px var(--dsa-brand);color:var(--dsa-text);font-weight:600;background:var(--dsa-tint)}
.dsa-tile i{display:block;width:44px;height:32px;border:2px solid currentColor;border-right:0;border-bottom:0;opacity:.8;margin:4px 0 0 18px}

/* Paare */
.dsa-pairs{display:flex;flex-direction:column;gap:8px}
.dsa-pair{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.dsa-pair code{font-size:12px;color:var(--dsa-sub)}

/* Vorschau */
.dsa-side{position:sticky;top:88px;display:flex;flex-direction:column;gap:12px;max-height:calc(100vh - 190px)}
/* Schmal: steht bewusst nach den Grundregeln, sonst gewinnen diese */
@container dsa (max-width:820px){.dsa-shell,.dsa-shell--preview{grid-template-columns:minmax(0,1fr)}.dsa-nav{position:static;flex-direction:row;flex-wrap:wrap}.dsa-nav button{width:auto}.dsa-nav__sep{display:none}.dsa-side{position:static;max-height:none;scroll-margin-top:210px}}
.dsa-preview-wrap{border:1px solid var(--dsa-line);border-radius:12px;overflow:hidden;background:var(--dsa-bg);display:flex;flex-direction:column;min-height:0}
.dsa-preview-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-bottom:1px solid var(--dsa-line);background:var(--dsa-elev);flex-wrap:wrap}
.dsa-preview-bar strong{font-size:13px}
.dsa-preview-scroll{overflow:auto;min-height:0;max-height:calc(100vh - 240px)}
.dsa-preview-frame{margin-inline:auto;transition:width .2s}

/* Sonstiges */
.dsa-report h4{margin:10px 0 4px;font-size:12px}
.dsa-report ul{margin:0;padding-left:18px}
.dsa-vars{max-height:260px;overflow:auto;font-family:ui-monospace,Menlo,monospace;font-size:12px;background:var(--dsa-fill);border-radius:8px;padding:10px;white-space:pre;user-select:all}
.dsa-loading{padding:48px;text-align:center;color:var(--dsa-sub)}
.dsa-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.dsa-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.dsa-logo{display:grid;place-items:center;min-height:120px;padding:20px;border:1px solid var(--dsa-line);border-radius:var(--dsa-r)}
.dsa-logo img{max-width:min(320px,100%);max-height:96px;object-fit:contain}
.dsa-logo--light{background:#fff}
.dsa-logo--dark{background:#111}
.dsa-logo--check{background:repeating-conic-gradient(#e8e8e8 0 25%,#fff 0 50%) 0 0/16px 16px}
.dsa-modal{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:24px;background:rgb(0 0 0/.45)}
.dsa-modal__box{display:flex;flex-direction:column;gap:12px;width:min(880px,100%);max-height:85vh;overflow:auto;padding:18px;background:var(--dsa-bg);border:1px solid var(--dsa-line);border-radius:12px;box-shadow:0 20px 50px rgb(0 0 0/.25)}
.dsa-modal__head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.dsa-modal__search{display:flex;gap:8px}
.dsa-mediagrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px}
.dsa-mediagrid__item{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--dsa-line);border-radius:var(--dsa-r);background:repeating-conic-gradient(#d9d9d9 0 25%,#f2f2f2 0 50%) 0 0/12px 12px;cursor:pointer;color:var(--dsa-text);font:inherit;font-size:12px;text-align:left}
.dsa-mediagrid__item:hover,.dsa-mediagrid__item:focus-visible{border-color:var(--dsa-brand);outline:none}
.dsa-mediagrid__item img{width:100%;height:80px;object-fit:contain}
.dsa-mediagrid__item span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:var(--dsa-bg);color:var(--dsa-text);border-radius:4px;padding:2px 4px}
`;
