var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// worker.js
import { siteHeader, siteFollow, siteFooter, siteSocials, SOCIAL_URLS, TWITTER_HANDLE } from "./chrome.js";
import "./public/assets/md.js";
import { TOOLS, REGIONS, toolBySlug, AI_LIMITS } from "./tools.js";
import { WorkerEntrypoint } from "cloudflare:workers";
import { sendWelcome, listSubscribers, removeSubscriber, emailPost, postEmailStatus, mailReady } from "./mail.js";
var FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500;600;700&family=Bodoni+Moda:ital,opsz,wght@1,6..96,500;1,6..96,600;1,6..96,700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/site.css">`;
var CSS = `
:root{--gold:#B0894E;--gold-ink:#7A5C2E;--muted:#6B625A;--ink:#1A1512;--warm:#FAF8F4;--blush:#EDE6D9;--cream:#F2ECE1;--line:#EADFD2;--r:22px}
*{box-sizing:border-box}html,body{margin:0;padding:0;max-width:100%;overflow-x:hidden}
body{background:var(--warm);color:var(--ink);font-family:'Jost',system-ui,sans-serif;font-size:1.0rem;line-height:1.6;-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}a{color:inherit;text-decoration:none}
.wrap{width:var(--sx-wrap);margin-inline:auto}
.serif{font-family:'Jost',system-ui,sans-serif;font-weight:400;line-height:1.08;letter-spacing:-.01em}
.serif em{font-family:'Bodoni Moda',Georgia,serif;font-style:italic;font-weight:600;font-optical-sizing:none;font-variation-settings:'opsz' 22}
.mono{font-family:'Jost',system-ui,sans-serif;text-transform:uppercase;letter-spacing:.14em;font-size:.72rem;font-weight:700}
.btn{font-family:'Jost',system-ui,sans-serif;display:inline-flex;align-items:center;gap:.5em;font-weight:600;border-radius:100px;padding:.7em 1.3em;font-size:.92rem;cursor:pointer;border:2px solid transparent;transition:transform .12s}
.btn:hover{transform:translateY(-1px)}.btn-dark{background:var(--ink);color:#fff}.btn-cream{background:var(--warm);color:var(--gold-ink);border-color:var(--gold-ink)}
.tag{display:inline-block;font-family:'Jost',system-ui,sans-serif;text-transform:uppercase;letter-spacing:.12em;font-size:.62rem;font-weight:700;color:var(--gold-ink)}
.tag-pill{display:inline-block;font-family:'Jost',system-ui,sans-serif;text-transform:uppercase;letter-spacing:.1em;font-size:.6rem;font-weight:700;padding:.45em .9em;border-radius:100px;background:var(--blush);color:var(--gold-ink)}
/* journal index */
.jhead{padding:4rem 0 2rem}.jhead .eyebrow{color:var(--gold-ink)}.jhead h1{font-size:clamp(2.4rem,5vw,4rem);margin:.8rem 0 0}.jhead p{color:#4a433b;max-width:46ch;margin:1rem 0 0;font-size:1.15rem}
.posts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.3rem;padding-bottom:4rem}
@media(max-width:820px){.posts{grid-template-columns:1fr}}
.post{border:1px solid #eadfd2;border-radius:var(--r);padding:1.5rem;background:#fff;display:flex;flex-direction:column;gap:.7rem;transition:transform .15s,box-shadow .15s}
.post:hover{transform:translateY(-4px);box-shadow:0 14px 40px rgba(20,18,16,.08)}
.post h3{font-family:'Jost',system-ui,sans-serif;font-weight:700;font-size:1.3rem;line-height:1.14;margin:0}
.post .ex{color:#5a534b;font-size:.9rem;margin:0}.post .meta{margin-top:auto;font-size:.8rem;color:var(--muted)}
.pill-row{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
/* article */
.article{padding:3rem 0 2rem}.article .back{display:block;width:max-content;margin-bottom:1.4rem;color:var(--gold-ink);font-weight:700;font-size:.9rem}
.a-head{max-width:680px;margin:1.5rem auto 0}.a-head .meta{color:var(--muted);font-size:.85rem;margin-top:1rem}
.a-head h1{font-size:clamp(2rem,4.5vw,3.4rem);margin:1rem 0 0}
.body{max-width:680px;margin:2.5rem auto 0;font-size:1.12rem;color:#2b2620}
.body p{margin:1.3rem 0}.body h3{font-family:'Jost',system-ui,sans-serif;font-size:1.6rem;margin:2.2rem 0 .6rem}
.body ul{padding-left:1.2rem}.body li{margin:.4rem 0}
.body blockquote,.body .pull{border-left:4px solid var(--gold);margin:2rem 0;padding:.4rem 0 .4rem 1.4rem;font-family:'Bodoni Moda',serif;font-style:italic;font-size:1.5rem;line-height:1.3;color:var(--ink)}
.body a:not(.btn){color:var(--gold-ink);text-decoration:underline}
.body .gg{font-weight:700}
.body .photo{margin:2rem 0}.body .photo img{display:block;width:100%;height:auto;border-radius:var(--r)}
.body>p:first-child::first-letter{font-family:'Bodoni Moda',serif;font-weight:600;font-size:3.4rem;float:left;line-height:.8;padding:.05em .12em 0 0;color:var(--gold)}
.empty{max-width:600px;margin:3rem auto;text-align:center;color:var(--muted)}
.empty-left{margin:1rem 0 4rem;text-align:left;font-size:1.05rem}
.about-hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:clamp(2rem,5vw,4.5rem);align-items:center;padding:4rem 0 3.5rem}
.about-hero .eyebrow{color:var(--gold-ink)}
.about-hero h1{font-size:clamp(2.4rem,5vw,4rem);margin:.8rem 0 0}
.about-hero p{color:#4a433b;max-width:44ch;margin:1.1rem 0 0;font-size:1.15rem}
.about-hero img{width:100%;aspect-ratio:6/5;object-fit:cover;border-radius:var(--r);box-shadow:0 24px 60px rgba(20,18,16,.14)}
.about-socials{margin-top:2.4rem}.about-socials .eyebrow{color:var(--gold-ink);margin:0 0 .9rem}.about-socials .sx-socs a{color:#fff;text-decoration:none}
.about-story{border-top:1px solid var(--line);padding-bottom:3rem}
.about-story .body>p:first-child{font-size:1.3rem;line-height:1.55;color:var(--ink)}
.about-story .body>p:first-child::first-letter{all:unset}
@media(max-width:820px){.about-hero{grid-template-columns:1fr;padding:2.5rem 0 2.5rem}.about-hero img{order:-1;aspect-ratio:4/3}}
/* release 2: blog listing */
.chips{display:flex;flex-wrap:wrap;gap:.5rem;margin:1.6rem 0 0}
.chip{display:inline-flex;align-items:center;gap:.4em;padding:.5em 1em;border-radius:100px;border:1.5px solid #DCD0BE;font-size:.86rem;font-weight:600;color:var(--ink);background:#fff}
.chip span{color:var(--muted);font-weight:500}
.chip:hover{border-color:var(--gold-ink)}
.chip[aria-current]{background:var(--ink);border-color:var(--ink);color:#fff}.chip[aria-current] span{color:#D9BF8F}
.featured{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(1.4rem,4vw,3rem);align-items:center;margin:0 0 2.6rem;padding-bottom:2.6rem;border-bottom:1px solid var(--line)}
.featured:hover h2{color:var(--gold-ink)}
.featured h2{font-family:'Jost',system-ui,sans-serif;font-weight:500;font-size:clamp(1.7rem,3.2vw,2.5rem);line-height:1.1;letter-spacing:-.01em;margin:.7rem 0 0}
.featured p{color:#4a433b;font-size:1.08rem;margin:.9rem 0 0;max-width:52ch}
.featured .meta{display:block;margin-top:1rem;font-size:.85rem;color:var(--muted)}
@media(max-width:820px){.featured{grid-template-columns:1fr}}
.tile{position:relative;aspect-ratio:16/9;border-radius:var(--r);overflow:hidden;background:radial-gradient(110% 120% at 85% 10%,#4A3E33 0%,transparent 55%),#2A231E}
.tile img{width:100%;height:100%;object-fit:cover}
.tile .tt{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(1.1rem,3vw,1.8rem);color:#F2ECE1}
.tile .tt .s{font-size:.66rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase;opacity:.8}
.tile .tt .k{font-family:'Bodoni Moda',Georgia,serif;font-style:italic;font-weight:600;font-size:clamp(2.2rem,5vw,3.8rem);line-height:1;color:#D9BF8F;font-optical-sizing:none;font-variation-settings:'opsz' 22}
.kind{display:inline-block;font-family:'Jost',system-ui,sans-serif;font-size:.6rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.42em .85em;border-radius:100px;border:1.5px solid var(--gold-ink);color:var(--gold-ink)}
.kind-tested,.kind-practice{background:var(--gold-ink);color:#fff}
.post .pill-row{gap:.45rem}
/* release 2: article */
.a-dek{font-size:1.22rem;line-height:1.5;color:#4a433b;margin:1rem 0 0}
.byline{display:flex;align-items:center;gap:.8rem;margin-top:1.4rem;font-size:.88rem;color:var(--muted)}
.byline img{width:40px;height:40px;border-radius:50%;object-fit:cover}
.byline a{color:var(--ink);font-weight:600}
.byline .dot{opacity:.5}
.a-cover{max-width:880px;margin:2.2rem auto 0}.a-cover img{width:100%;border-radius:var(--r)}
.body h2{font-family:'Jost',system-ui,sans-serif;font-size:1.6rem;font-weight:600;line-height:1.2;margin:2.4rem 0 .6rem}
.body h3{font-weight:600;font-size:1.25rem!important;margin:1.8rem 0 .4rem!important}
.blk{margin:2rem 0;padding:1.3rem 1.5rem;border-radius:16px;background:#fff;border:1px solid var(--line);font-size:1.02rem}
.blk>:last-child{margin-bottom:0}.blk p{margin:.7rem 0}
.blk-h{margin:0 0 .4rem!important;font-size:.68rem;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--gold-ink)}
.blk-summary{background:var(--cream);border-color:transparent}
.blk-verdict{background:var(--ink);color:#F2ECE1;border-color:var(--ink)}.blk-verdict .blk-h{color:#D9BF8F}.blk-verdict a:not(.btn){color:#E5CF9F!important}
.blk-skip{border-left:4px solid #88796C}.blk-for{border-left:4px solid var(--gold)}
.blk-sources,.blk-disclosure{font-size:.9rem;color:#4a433b;background:transparent}
.blk-note{font-size:.84rem;color:var(--muted)}
.body .blk ul{margin:.4rem 0}
.share{max-width:680px;margin:2.6rem auto 0;display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;padding-top:1.6rem;border-top:1px solid var(--line)}
.share b{font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-right:.4rem}
.share a,.share button{display:inline-flex;align-items:center;padding:.5em 1em;border-radius:100px;border:1.5px solid #DCD0BE;background:#fff;font:inherit;font-size:.84rem;font-weight:600;color:var(--ink);cursor:pointer}
.share a:hover,.share button:hover{border-color:var(--gold-ink);color:var(--gold-ink)}
.author{max-width:680px;margin:2rem auto 0;display:grid;grid-template-columns:auto 1fr;gap:1.2rem;align-items:center;padding:1.4rem;border-radius:var(--r);background:var(--cream)}
.author img{width:76px;height:76px;border-radius:50%;object-fit:cover}
.author p{margin:.25rem 0 0;color:#4a433b;font-size:.95rem}
.author .n{margin:0;font-weight:700;color:var(--ink)}
.author a{color:var(--gold-ink);font-weight:600}
.more-wrap{border-top:1px solid var(--line);margin-top:3.5rem;padding:3rem 0 4rem}
.more-wrap h2{font-size:clamp(1.6rem,3vw,2.2rem);margin:0 0 1.4rem}
.tools-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin-top:2.4rem}
.tools-strip a{display:block;padding:1.1rem 1.2rem;border-radius:16px;background:#EAE2D7;color:var(--ink);font-weight:600;transition:transform .15s}
.tools-strip a:hover{transform:translateY(-3px)}
.tools-strip a span{display:block;margin-top:.3rem;font-size:.66rem;font-weight:700;letter-spacing:.11em;text-transform:uppercase;color:var(--gold-ink)}
@media(max-width:820px){.tools-strip{grid-template-columns:1fr}}
@media(max-width:520px){.author{grid-template-columns:1fr}.author img{width:60px;height:60px}}
.labels{max-width:680px;margin:3rem auto 0;padding:2.5rem 0 3rem;border-top:1px solid var(--line)}
.labels dl{display:grid;grid-template-columns:max-content 1fr;gap:.7rem 1.2rem;margin:1.2rem 0 0}
.labels dt{margin:0}.labels dd{margin:0;color:#4a433b}
@media(max-width:560px){.labels dl{grid-template-columns:1fr}.labels dd{margin-bottom:.6rem}}
/* release 3: tools */
.t-hero{padding:4rem 0 2.6rem}
.t-hero .eyebrow{color:var(--gold-ink)}
.t-hero h1{font-size:clamp(2.2rem,4.6vw,3.6rem);margin:.8rem 0 0;max-width:22ch}
.t-hero h1 em{color:var(--gold-ink)}
.t-hero p{color:#4a433b;font-size:1.15rem;max-width:54ch;margin:1rem 0 0}
.t-hero .acts{display:flex;gap:.8rem;flex-wrap:wrap;margin-top:1.6rem}
.btn-line{background:transparent;color:var(--ink);border:1.6px solid var(--ink)}.btn-line:hover{background:var(--ink);color:#fff}
.t-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:1rem;padding-bottom:4rem}
.t-card{display:flex;flex-direction:column;gap:.55rem;padding:1.5rem;border-radius:var(--r);background:#fff;border:1px solid var(--line);transition:transform .15s,box-shadow .15s}
.t-card:hover{transform:translateY(-4px);box-shadow:0 14px 40px rgba(20,18,16,.08)}
.t-card h2{font-family:'Jost',system-ui,sans-serif;font-size:1.25rem;font-weight:600;line-height:1.2;margin:0}
.t-card p{margin:0;color:#5a534b;font-size:.94rem}
.t-card .go{margin-top:auto;padding-top:.6rem;font-weight:700;font-size:.85rem;color:var(--gold-ink)}
.t-card.new{background:var(--ink);color:#F2ECE1;border-color:var(--ink)}.t-card.new p{color:#E5D9C4}.t-card.new .go,.t-card.new .tag{color:#D9BF8F}
.t-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,300px);gap:clamp(2rem,5vw,4rem);align-items:start;padding:2.6rem 0 4rem;border-top:1px solid var(--line)}
.t-body h2{font-family:'Jost',system-ui,sans-serif;font-size:1.4rem;font-weight:600;margin:2.2rem 0 .7rem}
.t-body h2:first-child{margin-top:0}
.t-body p,.t-body li{color:#2b2620;font-size:1.04rem}
.t-body ul,.t-body ol{padding-left:1.25rem;margin:.4rem 0}.t-body li{margin:.4rem 0}
.t-two{display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:1rem}
.t-two>div{padding:1.1rem 1.3rem;border-radius:16px;background:#fff;border:1px solid var(--line)}
.t-two h3{margin:0 0 .3rem;font-size:.7rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:var(--gold-ink)}
.t-two ul{margin:0;font-size:.96rem}
.t-limit{margin-top:1.6rem;padding:1.1rem 1.3rem;border-radius:16px;background:var(--cream);color:#2b2620}
.t-limit b{display:block;font-size:.7rem;letter-spacing:.13em;text-transform:uppercase;color:var(--gold-ink);margin-bottom:.3rem}
.t-side{position:sticky;top:96px;display:flex;flex-direction:column;gap:1rem}
.t-side .box{padding:1.3rem;border-radius:var(--r);background:#EAE2D7}
.t-side .box h3{margin:0 0 .6rem;font-size:.7rem;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:var(--gold-ink)}
.t-side .box a{display:block;padding:.45rem 0;border-bottom:1px solid rgba(122,92,46,.18);font-weight:600;font-size:.95rem}
.t-side .box a:last-child{border-bottom:0}.t-side .box a:hover{color:var(--gold-ink)}
.regions{width:100%;border-collapse:collapse;margin-top:.8rem;font-size:.95rem}
.regions th,.regions td{text-align:left;padding:.6rem .7rem;border-bottom:1px solid var(--line);vertical-align:top}
.regions th{font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.rg{display:inline-block;font-size:.62rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.35em .75em;border-radius:100px;background:var(--blush);color:var(--gold-ink);white-space:nowrap}
.rg.on{background:var(--gold-ink);color:#fff}
@media(max-width:860px){.t-body{grid-template-columns:1fr}.t-side{position:static}.t-two{grid-template-columns:1fr}}
/* software stack calculator */
.st{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,340px);gap:1.4rem;align-items:start;padding-bottom:3rem}
.st-panel{background:#fff;border:1px solid var(--line);border-radius:20px;padding:1.2rem;container-type:inline-size;min-width:0}
.st-row{position:relative;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:.7rem .6rem;align-items:end;padding:1.1rem 0;border-bottom:1px solid #E6DCCD}.st-row:first-child{padding-top:.2rem}
.st-product,.st-plan{grid-column:span 4;padding-right:0}.st-bill{grid-column:span 3}.st-group{grid-column:1/span 4;order:1}.st-seats,.st-used,.st-need,.st-price{order:2}.st-seats,.st-used{grid-column:span 3}.st-need{grid-column:span 4}.st-price{grid-column:span 2;min-width:0}
.st-hint,.st-miss{grid-column:1/-1;order:3;margin:0;font-size:.82rem;color:var(--muted)}.st-hint:empty{display:none}.st-hint a{color:var(--gold-ink);text-decoration:underline}.st-miss{color:#A3123F;font-weight:600}
.st-f span:first-child{display:block;font-size:.64rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);margin-bottom:.3rem}
.st-f input,.st-f select{width:100%;font:inherit;font-size:.95rem;color:var(--ink);border:1.5px solid #E0D3BF;border-radius:10px;padding:.55rem .6rem;background:#fff;min-height:42px}
.st-f input:focus,.st-f select:focus{outline:none;border-color:var(--gold-ink);box-shadow:0 0 0 3px rgba(122,92,46,.14)}
.st-in{position:relative;display:block}.st-in i{position:absolute;left:.6rem;top:50%;transform:translateY(-50%);font-style:normal;color:var(--muted);font-size:.9rem}.st-in input{padding-left:1.4rem}
.st-del{grid-column:12;justify-self:end;width:36px;height:42px;border:0;border-radius:10px;background:transparent;color:var(--muted);font-size:1.4rem;cursor:pointer}.st-del:hover{background:var(--cream);color:#A3123F}
.st-acts{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin-top:1rem}
.st-acts .link{background:none;border:0;font:inherit;font-weight:700;font-size:.88rem;color:var(--gold-ink);cursor:pointer;padding:.4rem}
.st-note{font-size:.85rem;color:var(--muted);min-height:1.2em;margin:.6rem 0 0}
.st-out{position:sticky;top:96px;background:#302A25;color:#F2ECE1;border-radius:20px;padding:1.4rem;display:flex;flex-direction:column;gap:1rem}
.st-out .k{font-size:.68rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#CDB78F}
.st-out .big{font-size:clamp(2.2rem,4vw,2.8rem);font-weight:500;line-height:1;letter-spacing:-.02em;color:#fff;margin-top:.35rem;font-variant-numeric:tabular-nums}
.st-figs{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}.st-figs .v{font-size:1.15rem;font-weight:600;margin-top:.2rem;font-variant-numeric:tabular-nums}
.st-g{margin-top:.7rem}.st-g-top{display:flex;justify-content:space-between;gap:.6rem;font-size:.88rem}.st-g-top small{color:#BFB2A0;font-size:.75rem;margin-left:.2rem}
.st-bar{height:6px;border-radius:100px;background:#4A3E33;margin-top:.35rem;overflow:hidden}.st-bar span{display:block;height:100%;background:#D9BF8F;transition:width .3s}
.st-empty{font-size:.9rem;color:#BFB2A0;margin:0}
.st-ov{background:#F2ECE1;color:var(--ink);border-radius:14px;padding:.9rem 1rem;font-size:.9rem}.st-ov p{margin:.35rem 0 0}.st-ov-h{margin:0!important;font-size:.66rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--gold-ink)}
.st-priv{font-size:.8rem;color:#BFB2A0;margin:0}
@media(max-width:1120px){.st{grid-template-columns:minmax(0,1fr)}.st-main{display:contents!important}.st-form{order:-2}.st-out{position:static;order:-1}.st-sticky:not([hidden]){display:block;position:sticky;bottom:0;z-index:5;margin:0 -.4rem;padding:.8rem 1rem;border-radius:14px 14px 0 0;background:#302A25;color:#fff;font-weight:600;text-align:center;font-variant-numeric:tabular-nums}}
body:has(#stackCalc){overflow-x:clip}/* hidden would stop the totals from sticking */
.st-sticky{display:none}.st-say{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}
.st-top{display:flex;justify-content:space-between;align-items:baseline;gap:1rem}.st-top .link{background:none;border:0;font:inherit;font-weight:700;font-size:.9rem;color:var(--gold-ink);cursor:pointer;padding:.4rem;white-space:nowrap}
.st-quick{display:flex;flex-wrap:wrap;gap:.45rem;margin:.2rem 0 1rem}.st-quick button{font:inherit;font-size:.88rem;min-height:38px;padding:.35rem .8rem;border:1.5px solid #E0D3BF;border-radius:100px;background:#fff;color:var(--ink);cursor:pointer}.st-quick button:hover{border-color:var(--gold-ink);background:#FBF6EC}
.st-eg{display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;justify-content:space-between;background:#F2ECE1;border-radius:14px;padding:.9rem 1rem;margin:.2rem 0 1rem}.st-eg[hidden]{display:none}.st-eg p{margin:0;flex:1 1 260px;font-size:.92rem}
.st-renews{grid-column:span 4;order:2}.st-out .save p{margin:.4rem 0 0;font-size:.86rem;color:#3A2E18}.st-out .save p:empty{display:none}.st-when{color:var(--gold-ink)!important;font-weight:600}
.st-mean{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.7rem;margin:.6rem 0 .8rem}.st-mean div{background:#FBF6EC;border-radius:14px;padding:.8rem 1rem}.st-mean span{display:block;font-size:.84rem;color:#5a534b}.st-mean b{font-size:1.45rem;font-weight:600;font-variant-numeric:tabular-nums}
.st-ask{display:flex;flex-wrap:wrap;gap:.6rem 1rem;align-items:center;justify-content:space-between;margin-top:1rem;font-size:.95rem}.st-ask>span:first-child{flex:1 1 260px}.st-ask input,.st-ask select{font:inherit;color:var(--ink);border:1.5px solid #E0D3BF;border-radius:10px;padding:.55rem .6rem;background:#fff;min-height:42px;width:170px}.st-ask .st-in input{padding-left:1.4rem}.st-ask input:focus,.st-ask select:focus{outline:none;border-color:var(--gold-ink);box-shadow:0 0 0 3px rgba(122,92,46,.14)}
.st-jobs{margin:.8rem 0 0;font-size:1.15rem;font-weight:600}.st-jobs:empty{display:none}
.st-dates{list-style:none;margin:.4rem 0;padding:0}.st-dates li{display:flex;justify-content:space-between;gap:1rem;align-items:center;padding:.7rem 0;border-bottom:1px solid #E6DCCD;font-size:.95rem}.st-dates small{display:block;color:var(--muted)}.st-dates .late{color:#A3123F;font-weight:600}
.st-next{background:#302A25;color:#F2ECE1;border-radius:24px;padding:clamp(1.5rem,4vw,2.8rem);margin-bottom:3rem}.st-next .eyebrow{color:#D9BF8F}.st-next h2{color:#fff;font-size:clamp(1.6rem,3vw,2.3rem);margin:.6rem 0 .8rem;max-width:22ch}.st-next p{max-width:64ch;margin:0}.st-next ul{margin:1rem 0 .4rem;padding-left:1.2rem;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:.4rem 2rem;max-width:760px}.st-next .btn-gold{background:#D9BF8F;color:#1A1512}.st-sample{color:#F2ECE1;text-decoration:underline;font-weight:600;padding:.4rem}.st-next .st-fine{font-size:.86rem;color:#CDBFAB;margin-top:1rem}
.st-out .big small{font-size:1rem;font-weight:500;color:#CDB78F;letter-spacing:0}.st-out .save{padding:.9rem 1rem;border-radius:14px;background:#D9BF8F;color:var(--ink)}.st-out .save .k{color:#4A3A1E}.st-out .save .v{font-size:1.7rem;font-weight:600;line-height:1.1;margin-top:.2rem;font-variant-numeric:tabular-nums}
.st-main{display:flex;flex-direction:column;gap:1.4rem;min-width:0}.st-panel h2{font-family:'Jost',system-ui,sans-serif;font-size:1.3rem;font-weight:600;margin:0 0 .4rem}.st-panel h3{font-size:1.02rem;margin:1.4rem 0 .3rem}
.st-quiet{margin:0 0 .6rem;font-size:.92rem;color:#5a534b}.st-rec{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:.8rem;align-items:start;padding:.9rem 1rem;margin-top:.6rem;border:1.5px solid #E0D3BF;border-radius:14px;cursor:pointer}.st-rec.on{border-color:var(--gold-ink);background:#FBF6EC}.st-rec input{width:20px;height:20px;margin:.1rem 0 0;accent-color:#7A5C2E}.st-rec b{display:block;font-size:1rem;line-height:1.3}.st-rec span small{display:block;margin-top:.2rem;font-size:.86rem;color:#5a534b}.st-rec em{font-family:inherit;font-style:normal;font-weight:600;font-size:1.1rem;text-align:right;font-variant-numeric:tabular-nums}.st-rec em small{display:block;font-size:.74rem;font-weight:400;color:var(--muted)}
.st-rec:focus-within{box-shadow:0 0 0 3px rgba(122,92,46,.25)}.st-list{margin:0;padding-left:1.1rem;font-size:.92rem}.st-list li{margin:.4rem 0}.st-list a{color:var(--gold-ink);text-decoration:underline}
@container (max-width:620px){.st-row{grid-template-columns:1fr 1fr}.st-row>*{grid-column:auto;order:0}.st-row>.st-product,.st-row>.st-plan,.st-row>.st-group,.st-row>.st-need,.st-row>.st-renews,.st-row>.st-hint,.st-row>.st-miss{grid-column:1/-1}.st-row>.st-product{padding-right:44px}.st-row>.st-seats,.st-row>.st-used{order:1}.st-row>.st-need,.st-row>.st-renews{order:2}.st-row>.st-hint,.st-row>.st-miss{order:3}.st-del{position:absolute;top:1.6rem;right:0}}
/* AI tools: free use and resets */
.ai{padding:2.6rem 0 3rem;border-top:1px solid var(--line)}.ai h2{font-size:clamp(1.7rem,3.2vw,2.4rem);margin:.6rem 0 0;max-width:24ch}.ai>.wrap>p{max-width:62ch;color:#4a433b}
.ai h3{font-family:'Jost',system-ui,sans-serif;font-size:1.25rem;font-weight:600;margin:2rem 0 .6rem}.ai ol{padding-left:1.25rem;max-width:70ch}.ai ol li{margin:.7rem 0}
.ai-words{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:1.1rem 2rem;margin:.8rem 0 0}.ai-words dt{font-weight:700;font-size:1.05rem}.ai-words dd{margin:.2rem 0 0;font-size:.97rem;color:#4a433b}
.ai-day{background:#F2ECE1;border-radius:18px;padding:1.3rem;margin-top:1.8rem}.ai-day h4{margin:0;font-size:1.15rem}.ai-day p{margin:.3rem 0 0;font-size:.9rem;color:#5a534b}.ai .ai-day ol{list-style:none;margin:1rem 0 0;padding:0;max-width:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:1rem 1.6rem}.ai .ai-day li{margin:0;border-top:3px solid #D9BF8F;padding-top:.6rem}.ai-day li b{display:block}.ai-day li span{font-size:.95rem}
.ai-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:1rem}.ai-card{background:#fff;border:1px solid var(--line);border-radius:18px;padding:1.3rem}.ai-card h4{margin:0 0 .6rem;font-size:1.15rem}.ai-card dl{margin:0}.ai-card dt{font-size:.7rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--gold-ink);margin-top:.8rem}.ai-card dd{margin:.15rem 0 0;font-size:.95rem;color:#2b2620}.ai-card p{margin:.9rem 0 0;font-size:.82rem;color:var(--muted)}.ai-card a{color:var(--gold-ink);text-decoration:underline}
`;
function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
__name(esc, "esc");
function escAttr(s) {
  return esc(s).replace(/'/g, "&#39;");
}
__name(escAttr, "escAttr");
function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
__name(slugify, "slugify");
function fmtDate(iso) {
  if (!iso) return "";
  const d = /* @__PURE__ */ new Date(iso + (iso.length <= 10 ? "T00:00:00Z" : ""));
  if (isNaN(d)) return iso;
  return d.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
__name(fmtDate, "fmtDate");
function readMins(md) {
  const w = globalThis.AFMD.plain(md).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(w / 200));
}
__name(readMins, "readMins");
var mdToHtml = (md) => globalThis.AFMD.mdToHtml(md);
function layout({ title, desc, body, active = "", canonical = "", ogType = "website", ogImage = "https://afterfivefounder.com/assets/og.jpg", head = "", noindex = false }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title><meta name="description" content="${escAttr(desc || "")}">
  <link rel="icon" href="/assets/favicon.png"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">${canonical ? `<link rel="canonical" href="${escAttr(canonical)}"><meta property="og:url" content="${escAttr(canonical)}">` : ""}${noindex ? '<meta name="robots" content="noindex">' : ""}
  <meta property="og:type" content="${ogType}"><meta property="og:site_name" content="After Five Founder"><meta property="og:title" content="${escAttr(title)}"><meta property="og:description" content="${escAttr(desc || "")}"><meta property="og:image" content="${escAttr(ogImage)}">${ogImage.endsWith("/assets/og.jpg") ? '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">' : ""}
  <meta name="twitter:card" content="summary_large_image"><meta name="twitter:site" content="${TWITTER_HANDLE}"><meta name="twitter:title" content="${escAttr(title)}"><meta name="twitter:description" content="${escAttr(desc || "")}"><meta name="twitter:image" content="${escAttr(ogImage)}">
  <link rel="alternate" type="application/rss+xml" title="After Five Founder" href="/feed.xml">
  ${FONTS}<style>${CSS}</style>${head}</head>
  <body>${siteHeader(active)}${body}${siteFollow({ source: "blog" })}${siteFooter()}<script src="/assets/site.js" defer><\/script><script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "dd631d4caee3489ca4fb0bec69f6f42e"}'><\/script></body></html>`;
}
__name(layout, "layout");
var CSP = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://cloudflareinsights.com https://static.cloudflareinsights.com";
var SEC = { "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", "x-frame-options": "DENY", "strict-transport-security": "max-age=31536000; includeSubDomains" };
function htmlResp(html, status = 200) {
  return new Response(html, { status, headers: { "content-type": "text/html;charset=utf-8", "content-security-policy": CSP, ...SEC } });
}
__name(htmlResp, "htmlResp");
function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", ...SEC, ...extra } });
}
__name(json, "json");
var SITE = "https://afterfivefounder.com";
var KINDS = globalThis.AFMD.KINDS;
var DEFAULT_OG = SITE + "/assets/og.jpg";
// Site-hosted images only (the CSP blocks other hosts).
function localImg(u) {
  return u && /^\/[^\/]/.test(u) ? u : "";
}
__name(localImg, "localImg");
function kindPill(k, tag) {
  return k && KINDS[k] && KINDS[k].toLowerCase() !== String(tag || "").toLowerCase() ? `<span class="kind kind-${esc(k)}" title="How this post is labelled: see About">${esc(KINDS[k])}</span>` : "";
}
__name(kindPill, "kindPill");
function tileHtml(a) {
  const img = localImg(a.cover_url);
  return `<div class="tile">${img ? `<img src="${escAttr(img)}" alt="" loading="lazy">` : `<div class="tt" aria-hidden="true"><span class="s">After Five &middot; The honest version</span><span class="k">${esc(a.tag || "Journal")}</span></div>`}</div>`;
}
__name(tileHtml, "tileHtml");
function postCard(a) {
  return `<a class="post" href="/blog/${esc(a.slug)}">
    <span class="pill-row"><span class="tag">${esc(a.tag || "Journal")}</span>${kindPill(a.kind, a.tag)}</span>
    <h3>${esc(a.title)}</h3>
    <p class="ex">${esc(a.excerpt || "")}</p>
    <span class="meta">${fmtDate(a.published_at)} &middot; ${a.read_minutes || 2} min read</span></a>`;
}
__name(postCard, "postCard");
function jsonLd(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, "\\u003c")}<\/script>`;
}
__name(jsonLd, "jsonLd");
var PUBLISHER = { "@type": "Organization", name: "After Five Founder", url: SITE + "/", logo: { "@type": "ImageObject", url: SITE + "/assets/logo-full.png" }, sameAs: SOCIAL_URLS };
var AUTHOR = { "@type": "Person", name: "Emma", url: SITE + "/about", jobTitle: "Founder, After Five Founder" };
async function publishedPosts(env) {
  const { results } = await env.DB.prepare(`SELECT * FROM articles WHERE status='published' ORDER BY published_at DESC, id DESC`).all();
  return results || [];
}
__name(publishedPosts, "publishedPosts");
async function journalIndex(env, url) {
  const all = await publishedPosts(env);
  const topic = (url.searchParams.get("topic") || "").trim();
  const counts = {};
  all.forEach((a) => { const t = a.tag || "Journal"; counts[t] = (counts[t] || 0) + 1; });
  const topics = Object.keys(counts).sort((x, y) => counts[y] - counts[x] || x.localeCompare(y));
  const match = topics.find((t) => t.toLowerCase() === topic.toLowerCase());
  const arts = match ? all.filter((a) => (a.tag || "Journal") === match) : all;
  const chips = topics.length > 1 ? `<nav class="chips" aria-label="Topics"><a class="chip" href="/blog"${match ? "" : ' aria-current="page"'}>All <span>${all.length}</span></a>${topics.map((t) => `<a class="chip" href="/blog?topic=${encodeURIComponent(t)}"${t === match ? ' aria-current="page"' : ""}>${esc(t)} <span>${counts[t]}</span></a>`).join("")}</nav>` : "";
  let list = "";
  if (arts.length) {
    const showFeat = !match && arts.length > 1;
    const feat = showFeat ? arts[0] : null;
    const rest = showFeat ? arts.slice(1) : arts;
    list = (feat ? `<a class="featured" href="/blog/${esc(feat.slug)}">${tileHtml(feat)}<div>
        <span class="pill-row"><span class="tag">Latest &middot; ${esc(feat.tag || "Journal")}</span>${kindPill(feat.kind, feat.tag)}</span>
        <h2>${esc(feat.title)}</h2>${feat.excerpt ? `<p>${esc(feat.excerpt)}</p>` : ""}
        <span class="meta">${fmtDate(feat.published_at)} &middot; ${feat.read_minutes || 2} min read</span></div></a>` : "") + `<div class="posts">${rest.map(postCard).join("")}</div>`;
  }
  const title = match ? `${match} \u2014 The Blog \u2014 After Five Founder` : "The Blog \u2014 After Five Founder";
  const body = `<header class="jhead"><div class="wrap">
      <span class="mono eyebrow">The Blog${match ? " &middot; " + esc(match) : ""}</span><h1 class="serif">The honest <em>version.</em></h1>
      <p>No gatekeeping, no jargon &mdash; just what I'm learning as I build, in real time.</p>${chips}</div></header>
    <div class="wrap">${list || '<p class="empty empty-left">The first post is on its way. Follow along below to hear when it lands.</p>'}</div>`;
  const canonical = SITE + "/blog" + (match ? "?topic=" + encodeURIComponent(match) : "");
  const ld = jsonLd({ "@context": "https://schema.org", "@type": "Blog", name: "After Five Founder \u2014 The Blog", url: SITE + "/blog", publisher: PUBLISHER, author: AUTHOR });
  return htmlResp(layout({ title, desc: "What I'm learning about small business technology, practical AI, software costs and better workflows \u2014 written by Emma, the founder of After Five.", body, active: "blog", canonical, head: ld }));
}
__name(journalIndex, "journalIndex");
// Calculators suggested under an article: the software-stack tool first, then two picked by topic.
var TOOL_BY_TOPIC = { ai: ["going-digital-costs", "monthly-operating-costs"], tools: ["going-digital-costs", "monthly-operating-costs"], systems: ["monthly-operating-costs", "new-employee-cost"], strategy: ["can-i-go-full-time", "start-up-costs"], "building in public": ["start-up-costs", "can-i-go-full-time"] };
function articleTools(tag) {
  const pick = TOOL_BY_TOPIC[String(tag || "").toLowerCase()] || ["start-up-costs", "monthly-operating-costs"];
  return ["software-stack"].concat(pick).map(toolBySlug).filter(Boolean);
}
__name(articleTools, "articleTools");
async function articlePage(env, slug) {
  const a = await env.DB.prepare(`SELECT * FROM articles WHERE slug=? AND status='published'`).bind(slug).first();
  if (!a) return htmlResp(layout({ title: "Not found \u2014 After Five Founder", body: `<div class="empty" style="padding:5rem 0"><h1 class="serif">Post not found</h1><p><a class="btn btn-dark" href="/blog">&larr; Back to the blog</a></p></div>`, active: "blog", noindex: true }), 404);
  const all = await publishedPosts(env);
  const others = all.filter((x) => x.slug !== a.slug);
  const related = others.filter((x) => (x.tag || "Journal") === (a.tag || "Journal")).concat(others.filter((x) => (x.tag || "Journal") !== (a.tag || "Journal"))).slice(0, 3);
  const pubDay = (a.published_at || "").slice(0, 10);
  const updDay = (a.updated_at || "").slice(0, 10);
  const updated = updDay && pubDay && updDay > pubDay ? updDay : "";
  const verified = a.verified_at ? fmtDate(a.verified_at) : "";
  const url = SITE + "/blog/" + a.slug;
  const cover = localImg(a.cover_url);
  const enc = encodeURIComponent;
  const body = `<article class="article"><div class="wrap">
      <div class="a-head"><a class="back" href="/blog">&larr; The Blog</a>
        <span class="pill-row"><a class="tag-pill" href="/blog?topic=${enc(a.tag || "Journal")}">${esc(a.tag || "Journal")}</a>${kindPill(a.kind, a.tag)}</span>
        <h1 class="serif">${esc(a.title)}</h1>
        ${a.excerpt ? `<p class="a-dek">${esc(a.excerpt)}</p>` : ""}
        <div class="byline"><img src="/assets/emma-about.jpg" alt="" width="40" height="40"><span>By <a href="/about">Emma</a> <span class="dot">&middot;</span> <time datetime="${escAttr(pubDay)}">${fmtDate(pubDay)}</time>${updated ? ` <span class="dot">&middot;</span> Updated <time datetime="${escAttr(updated)}">${fmtDate(updated)}</time>` : ""} <span class="dot">&middot;</span> ${a.read_minutes || 2} min read</span></div></div>
      ${cover ? `<figure class="a-cover"><img src="${escAttr(cover)}" alt=""></figure>` : ""}
      <div class="body">${globalThis.AFMD.mdToHtml(a.body_md, { verified })}</div>
      <div class="share"><b>Share</b>
        <a href="https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}" target="_blank" rel="noopener">LinkedIn</a>
        <a href="https://x.com/intent/post?url=${enc(url)}&amp;text=${enc(a.title)}" target="_blank" rel="noopener">X</a>
        <a href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}" target="_blank" rel="noopener">Facebook</a>
        <a href="mailto:?subject=${enc(a.title)}&amp;body=${enc(url)}">Email</a>
        <button type="button" data-copy="${escAttr(url)}">Copy link</button></div>
      <aside class="author"><img src="/assets/emma-about.jpg" alt="" width="76" height="76"><div><p class="n">Written by Emma</p><p>Founder of After Five. I grew up in New Zealand, moved to the US more than a decade ago, and have built a career at the intersection of business and technology. <a href="/about">More about me &rarr;</a></p></div></aside>
    </div></article>
    <section class="more-wrap"><div class="wrap">
      ${related.length ? `<h2 class="serif">Keep <em>reading.</em></h2><div class="posts" style="padding-bottom:0">${related.map(postCard).join("")}</div>` : ""}
      <div class="tools-strip">${articleTools(a.tag).map((t) => `<a href="/tools/${t.slug}">${esc(t.question)}<span>${esc(t.name)} calculator &rarr;</span></a>`).join("")}</div>
    </div></section>
    <script>document.querySelectorAll("[data-copy]").forEach(function(b){b.addEventListener("click",function(){var t=b.textContent;(navigator.clipboard?navigator.clipboard.writeText(b.getAttribute("data-copy")):Promise.reject()).then(function(){b.textContent="Copied";},function(){b.textContent="Copy failed";}).finally(function(){setTimeout(function(){b.textContent=t;},1800);});});});<\/script>`;
  const ld = jsonLd({
    "@context": "https://schema.org", "@type": "BlogPosting", headline: a.title, description: a.excerpt || undefined,
    datePublished: pubDay || undefined, dateModified: updated || pubDay || undefined, url, mainEntityOfPage: url,
    image: cover ? SITE + cover : DEFAULT_OG, author: AUTHOR, publisher: PUBLISHER, articleSection: a.tag || "Journal",
    wordCount: String(a.body_md || "").split(/\s+/).filter(Boolean).length
  });
  const meta = `<meta property="article:published_time" content="${escAttr(pubDay)}">${updated ? `<meta property="article:modified_time" content="${escAttr(updated)}">` : ""}<meta property="article:section" content="${escAttr(a.tag || "Journal")}">`;
  return htmlResp(layout({ title: a.title + " \u2014 After Five Founder", desc: a.excerpt, body, active: "blog", canonical: url, ogType: "article", ogImage: cover ? SITE + cover : DEFAULT_OG, head: meta + ld }));
}
__name(articlePage, "articlePage");
function toolHref(t) {
  return "/tools/" + t.slug;
}
__name(toolHref, "toolHref");
function toolAppHref(t) {
  return t.tab ? "/costing-suite.html#" + t.tab : "/tools/" + t.slug + "#calculator";
}
__name(toolAppHref, "toolAppHref");
function toolsIndex() {
  const cards = TOOLS.map((t) => `<a class="t-card${t.standalone ? " new" : ""}" href="${toolHref(t)}"><span class="tag">${t.standalone ? "New &middot; " : ""}${esc(t.name)}</span><h2>${esc(t.question)}</h2><p>${esc(t.description)}</p><span class="go">How it works &amp; open it &rarr;</span></a>`).join("");
  const body = `<header class="t-hero"><div class="wrap">
      <span class="mono eyebrow">The After Five Toolkit</span>
      <h1 class="serif">Better decisions start with <em>better numbers.</em></h1>
      <p>Practical tools for the decisions small business owners actually have to make. Free, and they all run in your browser: nothing you type is sent anywhere.</p>
    </div></header>
    <div class="wrap"><div class="t-grid">${cards}</div></div>`;
  const ld = jsonLd({ "@context": "https://schema.org", "@type": "CollectionPage", name: "The After Five Toolkit", url: SITE + "/tools", hasPart: TOOLS.map((t) => ({ "@type": "WebPage", name: t.title, url: SITE + toolHref(t) })) });
  return htmlResp(layout({ title: "Free small business calculators — After Five Founder", desc: "Free calculators for start-up costs, product pricing, running costs, hiring, going digital, going full-time and your software subscriptions.", body, active: "resources", canonical: SITE + "/tools", head: ld }));
}
__name(toolsIndex, "toolsIndex");
function regionTable() {
  const rows = Object.entries(REGIONS).map(([k, r]) => `<tr><td>${esc(r.name)}</td><td><span class="rg${r.status === "available" ? " on" : ""}">${r.status === "available" ? "Available" : "Not yet"}</span></td><td>${r.status === "available" ? esc(r.note) : "Coming once the figures are checked against official sources. Until then, you can type your own rates into the calculator."}</td></tr>`).join("");
  return `<h2>Which countries it works for</h2><table class="regions"><thead><tr><th>Region</th><th>Status</th><th>Notes</th></tr></thead><tbody>${rows}</tbody></table>`;
}
__name(regionTable, "regionTable");
function toolPage(t) {
  const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
  const others = TOOLS.filter((x) => x.slug !== t.slug);
  const app = t.standalone ? stackCalculatorHtml() + assessmentHtml() + aiLimitsHtml() : "";
  const body = `<header class="t-hero"><div class="wrap">
      <a class="back" href="/tools" style="display:block;width:max-content;margin-bottom:1.2rem;color:var(--gold-ink);font-weight:700;font-size:.9rem">&larr; All tools</a>
      <span class="mono eyebrow">${esc(t.title)}</span>
      <h1 class="serif">${esc(t.question)}</h1>
      <p>${esc(t.description)}</p>
      ${t.standalone ? "" : `<div class="acts"><a class="btn btn-dark" href="${toolAppHref(t)}">Open the calculator &rarr;</a><a class="btn btn-line" href="#how">How it works</a></div>`}
    </div></header>
    ${app}
    <div class="wrap t-body" id="how">
      <div>
        <h2>What it helps you decide</h2><p>${esc(t.helps)}</p>
        <h2>What you&rsquo;ll need</h2><ul>${li(t.needs)}</ul>
        <h2>How it&rsquo;s calculated</h2><ol>${li(t.how)}</ol>
        <div class="t-two"><div><h3>Included</h3><ul>${li(t.includes)}</ul></div><div><h3>Not included</h3><ul>${li(t.excludes)}</ul></div></div>
        <div class="t-limit"><b>Good to know</b>${esc(t.limits)}</div>
        ${t.regional ? regionTable() : ""}
        <p style="margin-top:2rem;font-size:.9rem;color:var(--muted)">Indicative figures for planning, not financial, tax or legal advice.${t.standalone ? "" : " Your entries save in this browser only, and you can export them to Excel."}</p>
        ${t.standalone ? "" : `<p style="margin-top:1.4rem"><a class="btn btn-dark" href="${toolAppHref(t)}">Open the calculator &rarr;</a></p>`}
      </div>
      <aside class="t-side"><div class="box"><h3>Other tools</h3>${others.map((x) => `<a href="${toolHref(x)}">${esc(x.question)}</a>`).join("")}</div></aside>
    </div>`;
  const ld = jsonLd([
    { "@context": "https://schema.org", "@type": "WebApplication", name: t.title, url: SITE + toolHref(t), description: t.description, applicationCategory: "BusinessApplication", operatingSystem: "Any (runs in your browser)", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: PUBLISHER },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Tools", item: SITE + "/tools" }, { "@type": "ListItem", position: 2, name: t.name, item: SITE + toolHref(t) }] }
  ]);
  return htmlResp(layout({ title: t.title + " — After Five Founder", desc: t.description, body: body + (t.standalone ? '<script type="module" src="/assets/stack.js"></script>' : ""), active: "resources", canonical: SITE + toolHref(t), head: ld }));
}
__name(toolPage, "toolPage");
function stackCalculatorHtml() {
  return `<section class="wrap" id="calculator" aria-label="Software stack calculator"><div class="st" id="stackCalc">
      <div class="st-main">
        <div class="st-panel st-form">
          <div class="st-top"><h2>What you pay for</h2><button type="button" class="link" id="stTry">See an example</button></div>
          <div class="st-eg" id="stExample" hidden><p><b>This is a made-up business.</b> Change anything to see how it works. Your own list is safe.</p><button type="button" class="btn btn-dark" id="stBack">Back to my list</button></div>
          <p class="st-quiet">Tap the ones you pay for, or choose from the full list. Add your plan and seats, and we fill in the list price. Prices are US dollars before tax.</p>
          <div class="st-quick" id="stQuick" role="group" aria-label="Quick add"></div>
          <div id="stRows"></div>
          <div class="st-acts"><button type="button" class="btn btn-dark" id="stAdd">+ Add a tool</button><button type="button" class="link" id="stClear">Clear all</button></div>
        </div>
        <div class="st-panel"><h2>Where you could save</h2><div id="stRecs"></div></div>
        <div class="st-panel"><h2>What it adds up to</h2>
          <div class="st-mean"><div><span>Every day</span><b id="stDay">$0.00</b></div><div><span>Five years, as you are now</span><b id="stFive">$0</b></div><div><span>Five years, after your changes</span><b id="stFiveAfter">$0</b></div></div>
          <p class="st-quiet">Five years is simply today&rsquo;s cost times five, if nothing changed.</p>
          <label class="st-ask"><span>What do you keep from a typical job or sale, after its costs?</span><span class="st-in"><i>$</i><input id="stKeep" type="number" inputmode="decimal" min="0" step="1" placeholder="150"></span></label>
          <p class="st-jobs" id="stJobs" role="status"></p>
        </div>
        <div class="st-panel"><h2>Decide before you renew</h2><div id="stRenewals"></div>
          <label class="st-ask"><span>How early do you want to decide? Check your contract, because some ask for notice.</span><select id="stNotice"><option value="14">2 weeks before</option><option value="30">30 days before</option><option value="60">60 days before</option><option value="90">90 days before</option></select></label>
        </div>
        <div class="st-panel st-take"><h2>Take your plan with you</h2>
          <p class="st-quiet">The Excel workbook has your action plan, every subscription, renewal dates and totals that update as you change it. The calendar file reminds you before each renewal, and to check this list again in six months.</p>
          <div class="st-acts"><button type="button" class="btn btn-dark" id="stExport">Download for Excel</button><button type="button" class="btn btn-line" id="stCal">Add calendar reminders</button></div>
          <p class="st-note" id="stNote" role="status"></p>
        </div>
      </div>
      <aside class="st-out" aria-label="Your totals">
        <div><div class="k">You spend now</div><div class="big"><span id="stNow">$0</span> <small>a year</small></div></div>
        <div><div class="k">After the changes you tick</div><div class="big"><span id="stAfter">$0</span> <small>a year</small></div></div>
        <div class="save"><div class="k">You&rsquo;d save</div><div class="v"><span id="stSave">$0</span> a year</div><p id="stStarts"></p></div>
        <div class="st-figs"><div><div class="k">Now, per month</div><div class="v" id="stMonthly">$0.00</div></div><div><div class="k">Tools counted</div><div class="v" id="stCount">0</div></div></div>
        <p class="st-empty" id="stWaiting" hidden></p>
        <div><div class="k">By what it&rsquo;s for</div><div id="stGroups"></div></div>
        <div class="st-ov" id="stOverlap" hidden></div>
        <p class="st-priv">Saved in this browser only. Nothing you type is sent anywhere.</p>
      </aside>
      <p class="st-say" id="stSay" role="status"></p>
    </div><div class="st-sticky" id="stBar" aria-hidden="true" hidden></div><noscript><p>The calculator needs JavaScript turned on.</p></noscript></section>`;
}
__name(stackCalculatorHtml, "stackCalculatorHtml");
function assessmentHtml() {
  const url = "https://minnowbyteit.com/automation-assessment/";
  return `<section class="wrap" aria-labelledby="nextStep"><div class="st-next">
      <span class="mono eyebrow">The next step</span>
      <h2 class="serif" id="nextStep">Subscriptions sorted. What about the work around them?</h2>
      <p>This calculator looks at what you pay for software. It can&rsquo;t see the hours that go into quotes, chasing payments and copying things from one tool to another. The <b>Automation and AI Assessment</b> does. You answer plain questions about your week, and get a report written for your business:</p>
      <ul><li>Your top three changes, in order</li><li>What to automate, and where AI helps or doesn&rsquo;t</li><li>Options with costs, payback and sources</li><li>One small test to run first, then a 90-day plan</li></ul>
      <div class="st-acts"><a class="btn btn-gold" href="${url}" target="_blank" rel="noopener">See the assessment</a><a class="st-sample" href="${url}sample/" target="_blank" rel="noopener">Read a sample report</a></div>
      <p class="st-fine">It&rsquo;s a separate paid report for US businesses from Minnow Byte IT, Emma&rsquo;s own company. Your list stays here and isn&rsquo;t passed on.</p>
    </div></section>`;
}
__name(assessmentHtml, "assessmentHtml");
function aiLimitsHtml() {
  const card = (a) => `<div class="ai-card"><h4>${esc(a.name)}</h4><dl>${a.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl><p>From ${a.sources.map(([label, url]) => `<a href="${escAttr(url)}" target="_blank" rel="noopener">${esc(label)}</a>`).join(", ")}</p></div>`;
  return `<section class="ai" id="ai-limits"><div class="wrap">
      <span class="mono eyebrow" style="color:var(--gold-ink)">AI tools</span>
      <h2 class="serif">Get everything out of the free plan first.</h2>
      <p>AI tools don&rsquo;t run out for good. Most give you an allowance that fills back up on a timer. Learn the timer and you may not need a bigger plan.</p>
      <h3>New to this? The words in plain English</h3><dl class="ai-words">${AI_LIMITS.words.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <div class="ai-day"><h4>${esc(AI_LIMITS.example.title)}</h4><p>${esc(AI_LIMITS.example.note)}</p><ol>${AI_LIMITS.example.steps.map(([k, v]) => `<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join("")}</ol></div>
      <h3>How to make it last</h3><ol>${AI_LIMITS.tips.map(([k, v]) => `<li><b>${esc(k)}</b> ${esc(v)}</li>`).join("")}</ol>
      <h3>When each one fills back up</h3><div class="ai-grid">${AI_LIMITS.tools.map(card).join("")}</div>
      <p style="font-size:.88rem;color:var(--muted);margin-top:1.2rem">Checked ${esc(AI_LIMITS.checked)}. AI companies change these limits often and without much notice, so trust what your own account shows.</p>
    </div></section>`;
}
__name(aiLimitsHtml, "aiLimitsHtml");
async function sitemap(env) {
  let posts = [];
  try { posts = await publishedPosts(env); } catch (e) {}
  const stat = ["/", "/about", "/blog", "/tools", "/costing-suite.html", "/shop.html"].concat(TOOLS.map((t) => "/tools/" + t.slug));
  const urls = stat.map((p) => `<url><loc>${SITE}${p}</loc></url>`).concat(posts.map((a) => `<url><loc>${SITE}/blog/${esc(a.slug)}</loc>${(a.updated_at || a.published_at) ? `<lastmod>${esc((a.updated_at || a.published_at).slice(0, 10))}</lastmod>` : ""}</url>`));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`, { headers: { "content-type": "application/xml;charset=utf-8", "cache-control": "max-age=3600", ...SEC } });
}
__name(sitemap, "sitemap");
// RSS 2.0 feed of published posts (newest 20), full text included.
function rfc822(day) {
  const d = new Date((day || "").length <= 10 ? (day || "") + "T12:00:00Z" : String(day).replace(" ", "T") + (/[Z+]/.test(day) ? "" : "Z"));
  return isNaN(d) ? new Date().toUTCString() : d.toUTCString();
}
__name(rfc822, "rfc822");
function cdata(s) {
  return "<![CDATA[" + String(s == null ? "" : s).replace(/]]>/g, "]]]]><![CDATA[>") + "]]>";
}
__name(cdata, "cdata");
async function feed(env) {
  let posts = [];
  try { posts = (await publishedPosts(env)).slice(0, 20); } catch (e) {}
  const items = posts.map((a) => {
    const link = `${SITE}/blog/${esc(a.slug)}`;
    return `<item><title>${esc(a.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${rfc822(a.published_at)}</pubDate><category>${esc(a.tag || "Journal")}</category><description>${esc(a.excerpt || "")}</description><content:encoded>${cdata(String(a.body_html || "").replace(/ src="\/(?!\/)/g, ` src="${SITE}/`))}</content:encoded></item>`;
  });
  const last = posts.length ? `<lastBuildDate>${rfc822(posts[0].updated_at || posts[0].published_at)}</lastBuildDate>` : "";
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>After Five Founder</title><link>${SITE}/blog</link><description>Building a business after hours: tools, systems and honest notes from the build.</description><language>en</language>${last}
<atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel></rss>
`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml;charset=utf-8", "cache-control": "max-age=900", ...SEC } });
}
__name(feed, "feed");
// Homepage: put the latest posts into the HTML so readers and crawlers see them without JavaScript.
// Markup matches the browser renderer in public/index.html.
function homeLatestHtml(posts) {
  const meta = (p) => `<span class="lt-meta">${fmtDate(p.published_at).replace(/^(\w+) (\d+), (\d+)$/, (m, mo, d, y) => mo.slice(0, 3) + " " + d + ", " + y)} &middot; ${p.read_minutes || 2} min read</span>`;
  const item = (p, i) => `<li><a class="lt-item" href="/blog/${esc(p.slug)}"><span class="n" aria-hidden="true">${i < 9 ? "0" : ""}${i + 1}</span><span class="lt-kicker">${esc(p.tag || "Journal")}</span><h3>${esc(p.title)}</h3>${meta(p)}</a></li>`;
  const acts = `<div class="acts"><a class="btn btn-dark" href="#join">Follow along</a><a class="btn btn-line" href="#toolkit">Try the calculators</a></div>`;
  if (!posts.length) return `<div class="lt-aside lt-empty"><h3>The first post is on its way.</h3><p>Follow along to hear when it lands. In the meantime, the calculators are ready to use.</p>${acts}</div>`;
  const p = posts[0], img = localImg(p.cover_url);
  const feat = `<a class="lt-feat" href="/blog/${esc(p.slug)}"><div class="lt-media">${img ? `<img src="${escAttr(img)}" alt="" loading="lazy">` : `<div class="lt-tile" aria-hidden="true"><span class="s">After Five &middot; The honest version</span><span><span class="k">${esc(p.tag || "Journal")}</span><span class="rule"></span></span></div>`}</div><span class="lt-kicker"><span class="new">Latest</span>${esc(p.tag || "Journal")}</span><h3>${esc(p.title)}</h3>${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""}${meta(p)}</a>`;
  const rest = posts.slice(1);
  return feat + (rest.length ? `<ol class="lt-list" start="2">${rest.map((x, i) => item(x, i + 1)).join("")}</ol>` : `<div class="lt-aside"><h3>More posts are on their way.</h3><p>Follow along to hear when the next one lands. In the meantime, the calculators are ready to use.</p>${acts}</div>`);
}
__name(homeLatestHtml, "homeLatestHtml");
async function homePage(request, env) {
  const asset = await env.ASSETS.fetch(request);
  if (!asset.ok || !(asset.headers.get("content-type") || "").includes("text/html")) return asset;
  const html = await asset.text();
  const marker = '<div class="lt-grid" id="latestGrid" aria-live="polite"><p class="lt-note">Loading the latest&hellip;</p></div>';
  let out = html;
  try {
    const { results } = await env.DB.prepare(`SELECT slug,title,excerpt,tag,cover_url,read_minutes,published_at FROM articles WHERE status='published' ORDER BY published_at DESC, id DESC LIMIT 4`).all();
    out = html.replace(marker, `<div class="lt-grid" id="latestGrid" aria-live="polite" data-ssr="1">${homeLatestHtml(results || [])}</div>`);
  } catch (e) {}
  const h = new Headers(asset.headers);
  h.delete("content-length");
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  return new Response(out, { status: asset.status, headers: h });
}
__name(homePage, "homePage");
var KIND_HELP = {
  tested: "I&rsquo;ve personally used or evaluated the product.",
  researched: "Based on checked external sources, not my own use.",
  "first-look": "Early coverage of a new product or feature.",
  practice: "A real business putting it to work.",
  journal: "My own observations and experiences.",
  comparison: "A structured look at the alternatives.",
  building: "Progress and lessons from something I&rsquo;m actually building."
};
function aboutPage() {
  const body = `<header class="wrap about-hero">
      <div>
        <span class="mono eyebrow">About \xB7 After Five</span>
        <h1 class="serif">Hi, I\u2019m Emma.</h1>
        <p>I grew up in New Zealand and moved to the US more than a decade ago. Since then, I\u2019ve built a career working at the intersection of business and technology.</p>
      </div>
      <img src="/assets/emma-about.jpg" alt="Emma, founder of After Five" width="615" height="512">
    </header>
    <div class="about-story"><div class="wrap">
      <div class="body">
        <p>I\u2019ve worked with businesses as they\u2019ve grown from small operations into companies with hundreds of employees. I\u2019ve seen businesses succeed, businesses fail, and plenty just trying to keep everything moving.</p>
        <p>And I\u2019ve seen the same problems come up again and again.</p>
        <p>Spreadsheets everywhere. Processes that take far too long. Software that doesn\u2019t talk to other software. Too many apps. Too much manual work.</p>
        <p>But AI has changed the conversation.</p>
        <p>Small businesses now have access to tools and capabilities that once would have required developers, consultants, expensive software or entire teams.</p>
        <p>That\u2019s what got me thinking about After Five.</p>
        <p>I wanted somewhere to explore what all of this actually means for small business.</p>
        <p>Not AI for the sake of AI. Not another subscription because somebody on the internet says you need it. And definitely not pretending every new tool is going to revolutionize your business.</p>
        <p>Sometimes the answer is AI. Sometimes it\u2019s automation. Sometimes it\u2019s simply getting more out of something you\u2019re already paying for.</p>
        <p>And sometimes the spreadsheet is perfectly fine.</p>
        <p>After Five is where I\u2019m giving things a go, figuring out what works, learning from what doesn\u2019t, and sharing it all along the way.</p>
        <blockquote class="pull">Because this isn\u2019t about having all the answers. It\u2019s about being willing to figure them out.</blockquote>
        <p style="margin-top:1.6rem"><a class="btn btn-dark" href="#join">Follow the journey</a></p>
        <div class="about-socials">
          <p class="mono eyebrow">Find After Five on</p>
          ${siteSocials()}
        </div>
      </div>
      <section class="labels" id="labels" aria-labelledby="labels-h">
        <h2 class="serif" id="labels-h" style="font-size:clamp(1.6rem,3vw,2.2rem);margin:0">How posts are <em>labelled.</em></h2>
        <p style="color:#4a433b;margin:.8rem 0 0">Some posts carry a label so you can tell what I&rsquo;ve used myself from what I&rsquo;ve researched. Personal posts often don&rsquo;t need one.</p>
        <dl>${Object.entries(KINDS).map(([k, n]) => `<dt><span class="kind kind-${k}">${n}</span></dt><dd>${KIND_HELP[k]}</dd>`).join("")}</dl>
      </section>
    </div></div>`;
  return htmlResp(layout({ active: "about", canonical: SITE + "/about", head: jsonLd({ "@context": "https://schema.org", "@type": "AboutPage", url: SITE + "/about", mainEntity: AUTHOR, publisher: PUBLISHER }), title: "About \u2014 After Five Founder", desc: "The story behind After Five \u2014 an honest experiment in what actually helps a small business, from AI to automation to getting more out of the tools you already pay for.", body }));
}
__name(aboutPage, "aboutPage");
async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(hmac, "hmac");
// Sessions are signed with SESSION_SECRET (or the admin password if that isn't set).
// With neither set, as on Preview URLs, nobody can sign in.
function sessionKey(env) {
  return env.SESSION_SECRET || env.ADMIN_PASSWORD || "";
}
__name(sessionKey, "sessionKey");
async function makeToken(env) {
  const p = "admin." + Date.now();
  return p + "." + await hmac(sessionKey(env), p);
}
__name(makeToken, "makeToken");
async function validToken(env, tok) {
  if (!tok || !sessionKey(env)) return false;
  const i = tok.lastIndexOf(".");
  if (i < 0) return false;
  const p = tok.slice(0, i), sig = tok.slice(i + 1);
  if (await hmac(sessionKey(env), p) !== sig) return false;
  const ts = parseInt(p.split(".")[1] || "0");
  return Date.now() - ts < 30 * 864e5;
}
__name(validToken, "validToken");
function cookie(req, name) {
  const c = req.headers.get("cookie") || "";
  const m = c.match(new RegExp("(?:^|; )" + name + "=([^;]+)"));
  return m ? decodeURIComponent(m[1]) : null;
}
__name(cookie, "cookie");
// Cloudflare Access: the blog editor signs in with a one-time code emailed by Cloudflare.
// It turns on once ACCESS_TEAM_DOMAIN and ACCESS_AUD are set on the Worker. From then on the
// password sign-in is switched off, and every editor request must carry a valid Access token
// (signed by your Zero Trust team, for this Access application, and not expired).
// ADMIN_EMAILS (optional, comma separated) narrows it further to just those addresses.
function accessOn(env) {
  return !!(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD);
}
__name(accessOn, "accessOn");
// Accepts "yourteam", "yourteam.cloudflareaccess.com" or "https://yourteam.cloudflareaccess.com".
function accessOrigin(env) {
  let d = String(env.ACCESS_TEAM_DOMAIN).trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!d.includes(".")) d += ".cloudflareaccess.com";
  return "https://" + d.toLowerCase();
}
__name(accessOrigin, "accessOrigin");
function b64urlBytes(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(s + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
}
__name(b64urlBytes, "b64urlBytes");
// Public keys for checking Access tokens, cached for an hour. Fetched again early if Cloudflare rotates them.
var accessKeys = null;
async function accessKey(env, kid) {
  const origin = accessOrigin(env);
  const age = accessKeys && accessKeys.origin === origin ? Date.now() - accessKeys.at : Infinity;
  if (age > 36e5 || (!accessKeys.keys.has(kid) && age > 6e4)) {
    const r = await fetch(origin + "/cdn-cgi/access/certs");
    if (!r.ok) return null;
    const keys = /* @__PURE__ */ new Map();
    for (const k of (await r.json()).keys || []) {
      if (k.kty !== "RSA" || !k.kid) continue;
      keys.set(k.kid, await crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]));
    }
    accessKeys = { origin, at: Date.now(), keys };
  }
  return accessKeys.keys.get(kid) || null;
}
__name(accessKey, "accessKey");
// Returns the signed-in email if the request carries a valid Access token, otherwise null.
async function accessEmail(req, env) {
  const tok = req.headers.get("Cf-Access-Jwt-Assertion") || cookie(req, "CF_Authorization");
  const parts = (tok || "").split(".");
  if (parts.length !== 3) return null;
  try {
    const dec = (s) => JSON.parse(new TextDecoder().decode(b64urlBytes(s)));
    const head = dec(parts[0]), claims = dec(parts[1]);
    if (head.alg !== "RS256") return null;
    const key = await accessKey(env, head.kid);
    if (!key) return null;
    if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64urlBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]))) return null;
    const now = Date.now() / 1e3;
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!aud.includes(String(env.ACCESS_AUD).trim())) return null;
    if (claims.iss !== accessOrigin(env)) return null;
    if (!claims.exp || claims.exp < now || (claims.nbf && claims.nbf > now + 60)) return null;
    const email = String(claims.email || "").toLowerCase();
    if (!email) return null;
    const allow = String(env.ADMIN_EMAILS || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
    if (allow.length && !allow.includes(email)) return null;
    return email;
  } catch (e) {
    return null;
  }
}
__name(accessEmail, "accessEmail");
async function authed(req, env) {
  if (accessOn(env)) return !!await accessEmail(req, env);
  return await validToken(env, cookie(req, "aff_session"));
}
__name(authed, "authed");
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || request.headers.get("x-forwarded-for") || "unknown";
}
__name(clientIp, "clientIp");
async function rateOk(env, key, limit, windowSec) {
  try {
    const now = Math.floor(Date.now() / 1e3);
    const row = await env.DB.prepare("SELECT count,window_start FROM rate_limits WHERE key=?").bind(key).first();
    if (!row || row.window_start < now - windowSec) {
      await env.DB.prepare("INSERT INTO rate_limits(key,count,window_start) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=1,window_start=?").bind(key, now, now).run();
      return true;
    }
    if (row.count >= limit) return false;
    await env.DB.prepare("UPDATE rate_limits SET count=count+1 WHERE key=?").bind(key).run();
    return true;
  } catch (e) {
    return true;
  }
}
__name(rateOk, "rateOk");
async function api(request, env, url, ctx) {
  const p = url.pathname, method = request.method;
  const secure = url.protocol === "https:" ? " Secure;" : "";
  if (p === "/api/login" && method === "POST") {
    if (accessOn(env)) return json({ ok: false, error: "The editor now signs in with an email code. Reload the page to get one." }, 410);
    if (!await rateOk(env, "login:" + clientIp(request), 8, 300)) return json({ ok: false, error: "Too many attempts. Try again in a few minutes." }, 429);
    const { password } = await request.json().catch(() => ({}));
    if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) return json({ ok: false, error: "Wrong password" }, 401);
    const tok = await makeToken(env);
    return json({ ok: true }, 200, { "set-cookie": `aff_session=${tok}; HttpOnly;${secure} SameSite=Lax; Path=/; Max-Age=${30 * 86400}` });
  }
  if (p === "/api/logout") {
    return json({ ok: true }, 200, { "set-cookie": `aff_session=; HttpOnly;${secure} SameSite=Lax; Path=/; Max-Age=0` });
  }
  if (p === "/api/latest" && method === "GET") {
    const n = Math.min(12, Math.max(1, parseInt(url.searchParams.get("n") || "6")));
    // Optional ?tag= narrows to one topic (used by the homepage "Building in public" block).
    const tag = (url.searchParams.get("tag") || "").trim().slice(0, 30);
    const cols = "slug,title,excerpt,tag,cover_url,read_minutes,published_at";
    const q = tag
      ? env.DB.prepare(`SELECT ${cols} FROM articles WHERE status='published' AND lower(tag)=lower(?) ORDER BY published_at DESC, id DESC LIMIT ?`).bind(tag, n)
      : env.DB.prepare(`SELECT ${cols} FROM articles WHERE status='published' ORDER BY published_at DESC, id DESC LIMIT ?`).bind(n);
    const { results } = await q.all();
    return json({ posts: results || [] }, 200, { "cache-control": "max-age=60" });
  }
  if (p === "/api/subscribe" && method === "POST") {
    if (!await rateOk(env, "sub:" + clientIp(request), 6, 600)) return json({ ok: false, error: "Too many attempts. Please try again shortly." }, 429);
    const b = await request.json().catch(() => ({}));
    if (b.company) return json({ ok: true });
    const email = (b.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 200) return json({ ok: false, error: "Please enter a valid email." }, 400);
    let added = false;
    try {
      const r = await env.DB.prepare(`INSERT INTO subscribers (email,source,created_at) VALUES (?,?,?) ON CONFLICT(email) DO NOTHING`).bind(email, (b.source || "site").slice(0, 40), (/* @__PURE__ */ new Date()).toISOString()).run();
      added = !!(r && r.meta && r.meta.changes);
    } catch (e) {
      return json({ ok: false, error: "Something went wrong. Please try again." }, 500);
    }
    // Only a brand-new address gets the welcome email (see mail.js). Someone who signs up again, or who
    // unsubscribed before, gets nothing, so nobody can use this form to email someone else repeatedly.
    if (added && mailReady(env)) {
      const welcome = sendWelcome(env, email);
      if (ctx && ctx.waitUntil) ctx.waitUntil(welcome); else await welcome;
    }
    return json({ ok: true });
  }
  if (!await authed(request, env)) return json({ ok: false, error: "unauthorized" }, 401);
  if (p === "/api/articles") {
    if (method === "GET") {
      let results;
      try {
        ({ results } = await env.DB.prepare(`SELECT id,slug,title,tag,status,published_at,updated_at,approved_at,unpublished_at FROM articles ORDER BY updated_at DESC`).all());
      } catch (e) {
        ({ results } = await env.DB.prepare(`SELECT id,slug,title,tag,status,published_at,updated_at FROM articles ORDER BY updated_at DESC`).all());
      }
      return json({ articles: results });
    }
    if (method === "POST") {
      return await saveArticle(env, await request.json(), null);
    }
  }
  if (p === "/api/articles/photos" && method === "POST") return await uploadPhoto(request, env);
  let m;
  if (m = p.match(/^\/api\/articles\/(\d+)$/)) {
    const id = parseInt(m[1]);
    if (method === "GET") {
      const a = await env.DB.prepare(`SELECT * FROM articles WHERE id=?`).bind(id).first();
      return a ? json({ article: a }) : json({ error: "not found" }, 404);
    }
    if (method === "PUT") {
      return await saveArticle(env, await request.json(), id);
    }
    if (method === "DELETE") {
      await env.DB.prepare(`DELETE FROM articles WHERE id=?`).bind(id).run();
      return json({ ok: true });
    }
  }
  return json({ error: "not found" }, 404);
}
__name(api, "api");
// Photos for blog posts live in the R2 bucket "after-five-blog-photos" (binding PHOTOS), not in this repo.
// The editor shrinks each photo in the browser (longest side 2000px, JPEG, which also drops location data)
// and posts the bytes here. Only signed-in editors get this far: the route sits under /api/articles,
// which Cloudflare Access protects, and api() checks authed() first.
var PHOTO_MAX_BYTES = 8 * 1024 * 1024;
var PHOTO_TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
function photoType(b) {
  if (b.length > 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return "jpg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47) return "png";
  if (b.length > 12 && String.fromCharCode(b[0], b[1], b[2], b[3]) === "RIFF" && String.fromCharCode(b[8], b[9], b[10], b[11]) === "WEBP") return "webp";
  return "";
}
__name(photoType, "photoType");
async function uploadPhoto(request, env) {
  if (!env.PHOTOS) return json({ ok: false, error: "Photo uploads aren\u2019t switched on for this site yet (no PHOTOS bucket)." }, 503);
  const len = parseInt(request.headers.get("content-length") || "0");
  if (len > PHOTO_MAX_BYTES) return json({ ok: false, error: "That photo is too big. Try one under 8 MB." }, 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) return json({ ok: false, error: "No photo was sent." }, 400);
  if (bytes.length > PHOTO_MAX_BYTES) return json({ ok: false, error: "That photo is too big. Try one under 8 MB." }, 413);
  const ext = photoType(bytes);
  if (!ext) return json({ ok: false, error: "That file isn\u2019t a JPEG, PNG or WebP photo." }, 415);
  const url = new URL(request.url);
  const name = slugify((url.searchParams.get("name") || "").replace(/\.[a-z0-9]{2,5}$/i, "")).slice(0, 50) || "photo";
  const now = new Date();
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => x.toString(16).padStart(2, "0")).join("");
  const key = `blog/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${name}-${rand}.${ext}`;
  await env.PHOTOS.put(key, bytes, { httpMetadata: { contentType: PHOTO_TYPES[ext], cacheControl: "public, max-age=31536000, immutable" } });
  return json({ ok: true, url: "/photos/" + key, bytes: bytes.length });
}
__name(uploadPhoto, "uploadPhoto");
// Serves /photos/<key> from R2. Each key is unique and never overwritten, so browsers and
// Cloudflare's cache keep it for a year; the edge cache means most views don't read R2 at all.
async function servePhoto(request, env, key, ctx) {
  if (!env.PHOTOS || !/^blog\/\d{4}\/\d{2}\/[a-z0-9-]+\.(jpg|png|webp)$/.test(key)) return new Response("Not found", { status: 404, headers: SEC });
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(new URL(request.url).origin + "/photos/" + key);
  if (cache) { const hit = await cache.match(cacheKey); if (hit) return hit; }
  const obj = await env.PHOTOS.get(key);
  if (!obj) return new Response("Not found", { status: 404, headers: SEC });
  const ext = key.split(".").pop();
  const resp = new Response(obj.body, { headers: { "content-type": PHOTO_TYPES[ext], "cache-control": "public, max-age=31536000, immutable", etag: obj.httpEtag, ...SEC } });
  if (cache) { const put = cache.put(cacheKey, resp.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put; }
  return resp;
}
__name(servePhoto, "servePhoto");
// Classification and checked date live in columns added by migrations/0001_editorial_fields.sql.
// Until that migration runs, posts still save; only these two fields are skipped.
async function saveEditorial(env, id, kind, verified) {
  try {
    await env.DB.prepare(`UPDATE articles SET kind=?,verified_at=? WHERE id=?`).bind(kind, verified, id).run();
    return "";
  } catch (e) {
    return /no such column/i.test(String(e && e.message)) ? "Saved, but the label and checked date need the database update in migrations/0001_editorial_fields.sql first." : "";
  }
}
__name(saveEditorial, "saveEditorial");
// Publishing is a human step: only the signed-in editor can make a post live, and the
// first publish records who approved it and when. Columns come from
// migrations/0002_approval_fields.sql; until it runs, posts still save and publish.
async function saveApproval(env, id, before, after, by = "editor") {
  if (before === after) return "";
  try {
    if (after === "published") await env.DB.prepare(`UPDATE articles SET approved_by=?,approved_at=datetime('now'),unpublished_at=NULL WHERE id=?`).bind(by, id).run();
    else if (before === "published") await env.DB.prepare(`UPDATE articles SET unpublished_at=datetime('now') WHERE id=?`).bind(id).run();
    return "";
  } catch (e) {
    return /no such column/i.test(String(e && e.message)) ? "Saved, but the approval record needs the database update in migrations/0002_approval_fields.sql first." : "";
  }
}
__name(saveApproval, "saveApproval");
async function saveArticle(env, b, id, by = "editor") {
  const title = (b.title || "").trim();
  if (!title) return json({ error: "Add a title first." }, 400);
  const slug = b.slug ? slugify(b.slug) : slugify(title);
  if (!slug) return json({ error: "The web address needs some letters or numbers." }, 400);
  const clash = await env.DB.prepare(`SELECT id FROM articles WHERE slug=? AND id IS NOT ?`).bind(slug, id).first();
  if (clash) return json({ error: "Another post already uses the address /blog/" + slug + ". Change the title or the web address." }, 409);
  const md = b.body_md || "";
  const html = mdToHtml(md);
  const tag = (b.tag || "Journal").trim().slice(0, 30) || "Journal";
  const excerpt = (b.excerpt || "").trim();
  const cover = localImg((b.cover_url || "").trim()) || null;
  const kind = KINDS[b.kind] ? b.kind : null;
  const verified = /^\d{4}-\d{2}-\d{2}$/.test(b.verified_at || "") ? b.verified_at : null;
  const status = b.status === "published" ? "published" : "draft";
  const read = readMins(md);
  if (id) {
    const cur = await env.DB.prepare(`SELECT published_at,status FROM articles WHERE id=?`).bind(id).first();
    if (!cur) return json({ error: "That post no longer exists." }, 404);
    let pub = cur.published_at;
    if (status === "published" && !pub) pub = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    await env.DB.prepare(`UPDATE articles SET slug=?,title=?,excerpt=?,body_md=?,body_html=?,tag=?,cover_url=?,series_id=NULL,series_order=0,status=?,read_minutes=?,published_at=?,updated_at=datetime('now') WHERE id=?`).bind(slug, title, excerpt, md, html, tag, cover, status, read, pub, id).run();
    const warn = [await saveEditorial(env, id, kind, verified), await saveApproval(env, id, cur.status, status, by)].filter(Boolean).join(" ");
    return json({ ok: true, id, slug, status, warn });
  }
  const pub = status === "published" ? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) : null;
  const r = await env.DB.prepare(`INSERT INTO articles (slug,title,excerpt,body_md,body_html,tag,cover_url,series_id,series_order,status,read_minutes,published_at) VALUES (?,?,?,?,?,?,?,NULL,0,?,?,?)`).bind(slug, title, excerpt, md, html, tag, cover, status, read, pub).run();
  const warn = [await saveEditorial(env, r.meta.last_row_id, kind, verified), await saveApproval(env, r.meta.last_row_id, "new", status, by)].filter(Boolean).join(" ");
  return json({ ok: true, id: r.meta.last_row_id, slug, status, warn });
}
__name(saveArticle, "saveArticle");
// access: Cloudflare Access is on. email: who is signed in (Access only).
function adminHtml({ access = false, email = "" } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Blog editor — After Five Founder</title>
  <link rel="icon" href="/assets/favicon.png">${FONTS}<style>${CSS}
  body{background:var(--cream)}
  .admin{width:min(1040px,calc(100% - 32px));margin:0 auto;padding:2rem 0 4rem}
  .login{max-width:380px;margin:5rem auto;padding:2.2rem;text-align:center;background:#fff;border:1px solid var(--line);border-radius:var(--r)}
  .login img{height:44px;width:auto;margin:0 auto 1.4rem}
  .login h1{font-size:2rem;margin:0}
  .field{display:block;margin:0 0 1.1rem}
  .field label{display:block;font-size:.7rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:.4rem}
  .field .help{font-size:.82rem;color:var(--muted);margin:.35rem 0 0}
  input,textarea{width:100%;font:inherit;font-size:1rem;color:var(--ink);border:1.5px solid #DCD0BE;border-radius:12px;padding:.7em .9em;background:#fff}
  input:focus,textarea:focus{outline:none;border-color:var(--gold-ink);box-shadow:0 0 0 3px rgba(122,92,46,.15)}
  #f_title{font-size:1.4rem;font-weight:500}
  textarea{min-height:420px;line-height:1.65;resize:vertical}
  .row2{display:grid;grid-template-columns:1fr 1fr;gap:1rem}.row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:1rem}
  select{width:100%;font:inherit;font-size:1rem;color:var(--ink);border:1.5px solid #DCD0BE;border-radius:12px;padding:.7em .9em;background:#fff}
  .split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.4rem;align-items:start}
  @media(max-width:860px){.split,.row2,.row3{grid-template-columns:1fr}}
  .toolbar{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;margin-bottom:1.5rem}
  .toolbar h1{font-size:2rem;margin:0}.toolbar .right{display:flex;gap:.8rem;align-items:center;flex-wrap:wrap}
  .list{display:flex;flex-direction:column;gap:.6rem}
  .li{display:flex;justify-content:space-between;align-items:center;gap:1rem;padding:1rem 1.2rem;background:#fff;border:1px solid var(--line);border-radius:14px}
  .li-main{min-width:0}.li-title{all:unset;cursor:pointer;font-weight:600;font-size:1.05rem}.li-title:hover{color:var(--gold-ink)}
  .acts{display:flex;gap:.9rem;align-items:center;flex-shrink:0}
  .st{display:inline-block;font-size:.62rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.35em .8em;border-radius:100px}
  .st.published{background:#E3F2E8;color:#1A6B3E}.st.draft{background:var(--blush);color:var(--gold-ink)}
  .link{background:none;border:0;padding:0;font:inherit;font-weight:700;font-size:.88rem;color:var(--gold-ink);cursor:pointer;text-decoration:none}
  .link:hover{text-decoration:underline}
  .ed-top{display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1.2rem}
  .preview{padding:1.4rem 1.6rem;background:#fff;border:1px solid var(--line);border-radius:12px;min-height:420px;max-height:70vh;overflow:auto}
  .preview.body{margin:0;max-width:none;font-size:1.02rem}
  .bar{position:sticky;bottom:0;display:flex;gap:.7rem;align-items:center;flex-wrap:wrap;margin-top:1rem;padding:1rem 0;background:var(--cream);border-top:1px solid var(--line)}
  .bar .spacer{flex:1}
  .btn-ghost{background:#fff;color:var(--ink);border-color:#DCD0BE}
  .danger{color:#A3123F}
  .msg{display:none;margin:0 0 1rem;padding:.75rem 1rem;border-radius:10px;font-weight:500}.msg.on{display:block}
  #msg{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:10;width:min(560px,calc(100% - 32px));box-shadow:0 12px 30px rgba(20,18,16,.15)}
  .msg.err{background:#FBE4EA;color:#A3123F}.msg.ok{background:#E3F2E8;color:#1A6B3E}
  .muted{color:var(--muted);font-size:.86rem}.empty-list{padding:2rem;text-align:center;background:#fff;border-radius:14px}
  .up-row{display:flex;gap:.5rem}.up-row input{min-width:0}.btn-sm{padding:.55em 1em;font-size:.85rem;flex-shrink:0}
  .cover-thumb{display:block;margin-top:.5rem;max-width:100%;max-height:120px;border-radius:10px;border:1px solid var(--line)}
  .lbl-row{display:flex;justify-content:space-between;align-items:baseline;gap:1rem}.lbl-row label{margin-bottom:.4rem}
  .preview .photo{margin:1.2rem 0}.preview .photo img{display:block;width:100%;height:auto;border-radius:10px}
  .cheats{display:flex;flex-wrap:wrap;gap:.4rem 1rem;font-size:.8rem;color:var(--muted);margin:.4rem 0 0}.cheats code{background:#fff;border:1px solid var(--line);border-radius:6px;padding:.05em .4em}
  </style></head><body>
  <main class="admin"${access ? ' data-auth="access"' : ""}>
    <section id="login" class="login"${email ? " hidden" : ""}>
      <img src="/assets/logo-wm.png" alt="After Five Founder">
      <h1 class="serif">Blog editor</h1>${access ? `
      <p class="muted">You\u2019re not signed in. Open <a class="link" href="https://afterfivefounder.com/admin">afterfivefounder.com/admin</a> and Cloudflare will email you a sign-in code.</p>` : `
      <p class="muted">Sign in to write and publish posts.</p>
      <div class="msg" id="loginErr" role="alert"></div>
      <div class="field" style="text-align:left"><label for="pw">Password</label><input type="password" id="pw" autocomplete="current-password"></div>
      <button class="btn btn-dark" id="btnLogin" style="width:100%;justify-content:center">Sign in</button>`}
    </section>

    <div id="app" hidden>
      <div class="msg" id="msg" role="status"></div>
      <section id="dash">
        <div class="toolbar">
          <div><h1 class="serif">Your <em>posts</em></h1><span class="muted" id="count"></span></div>
          <div class="right">
            <a class="link" href="/blog" target="_blank" rel="noopener">View the blog</a>
            ${email ? `<span class="muted">${esc(email)}</span>` : ""}<button class="link" id="btnLogout">Sign out</button>
            <button class="btn btn-dark" id="btnNew">+ New post</button>
          </div>
        </div>
        <div class="list" id="list"></div>
      </section>

      <section id="editor" hidden>
        <div class="ed-top"><button class="link" id="btnBack">&larr; All posts</button><span id="ed-state" class="st draft"></span></div>
        <input type="hidden" id="f_id">
        <div class="field"><label for="f_title">Title</label><input id="f_title" placeholder="What's this post called?"></div>
        <div class="field"><label for="f_excerpt">Summary</label><input id="f_excerpt" placeholder="One or two sentences. Shows on the blog and home page cards."></div>
        <div class="row2">
          <div class="field"><label for="f_tag">Topic</label><input id="f_tag" list="tags" placeholder="Journal"><datalist id="tags"><option>Journal</option><option>AI</option><option>Tools</option><option>Systems</option><option>Strategy</option><option>Mindset</option><option>Building in public</option></datalist></div>
          <div class="field"><label for="f_slug">Web address</label><input id="f_slug" placeholder="Leave blank to use the title"><p class="help" id="slugHint"></p></div>
        </div>
        <div class="row3">
          <div class="field"><label for="f_kind">Label <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></label><select id="f_kind"><option value="">No label</option>${Object.entries(KINDS).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select><p class="help">Only pick Hands-on tested if you&rsquo;ve used it yourself.</p></div>
          <div class="field"><label for="f_verified">Prices checked on <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></label><input id="f_verified" type="date"><p class="help">Shown in a &ldquo;What it costs&rdquo; block.</p></div>
          <div class="field"><label for="f_cover">Cover photo <span style="text-transform:none;letter-spacing:0;font-weight:500">(optional)</span></label><div class="up-row"><input id="f_cover" placeholder="Upload a photo, or paste /assets/..."><button type="button" class="btn btn-ghost btn-sm" id="btnCover">Upload</button></div><img id="coverThumb" class="cover-thumb" alt="" hidden><p class="help">A real screenshot or photo. It&rsquo;s shrunk to web size before it uploads.</p></div>
        </div>
        <div class="split">
          <div class="field"><div class="lbl-row"><label for="f_body">Post</label><button type="button" class="link" id="btnPhoto">+ Add a photo</button></div><textarea id="f_body" placeholder="Start writing. Leave a blank line between paragraphs."></textarea>
            <div class="cheats"><span><code>**bold**</code></span><span><code>*italic*</code></span><span><code>## Heading</code></span><span><code>&gt; Quote</code></span><span><code>- List item</code></span><span><code>[link](https://...)</code></span><span><code>![what the photo shows](/photos/...)</code></span></div>
            <div class="cheats"><span>Optional blocks:</span><span><code>::: summary</code></span><span><code>::: costs</code></span><span><code>::: for</code></span><span><code>::: skip</code></span><span><code>::: before</code></span><span><code>::: verdict</code></span><span><code>::: sources</code></span><span><code>::: disclosure</code></span><span>then your text, then <code>:::</code></span></div></div>
          <div class="field"><label>Preview</label><div class="preview body" id="prev"></div></div>
        </div>
        <input type="file" id="photoFile" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden>
        <div class="bar">
          <button class="btn btn-dark" id="btnPublish">Publish</button>
          <button class="btn btn-ghost" id="btnDraft">Save draft</button>
          <a class="link" id="btnView" target="_blank" rel="noopener" hidden>View post</a>
          <span class="spacer"></span>
          <button class="link danger" id="btnDelete" hidden>Delete post</button>
        </div>
      </section>
    </div>
  </main>
  <script src="/assets/md.js" defer><\/script><script src="/assets/admin.js" defer><\/script></body></html>`;
}
__name(adminHtml, "adminHtml");
async function adminPage(request, env) {
  if (!accessOn(env)) return htmlResp(adminHtml());
  return htmlResp(adminHtml({ access: true, email: await accessEmail(request, env) || "" }));
}
__name(adminPage, "adminPage");
var worker_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    let p = url.pathname;
    if (/^\/blog(\/|\.html|$)/.test(p)) p = p.replace("/blog", "/journal");
    try {
      if (p.startsWith("/api/")) return await api(request, env, url, ctx);
      if (p === "/admin" || p === "/admin/") return await adminPage(request, env);
      if (p.startsWith("/photos/") && (request.method === "GET" || request.method === "HEAD")) return await servePhoto(request, env, p.slice(8), ctx);
      if (p === "/about" || p === "/about/") return aboutPage();
      if (p === "/") return await homePage(request, env);
      if (p === "/sitemap.xml") return await sitemap(env);
      if (p === "/feed.xml" || p === "/rss.xml" || p === "/feed" || p === "/rss") return await feed(env);
      if (p === "/tools" || p === "/tools/") return toolsIndex();
      let tm;
      if (tm = p.match(/^\/tools\/([a-z0-9-]+)\/?$/)) { const t = toolBySlug(tm[1]); if (t) return toolPage(t); }
      if (p === "/journal" || p === "/journal/" || p === "/journal.html") return await journalIndex(env, url);
      let m;
      if (m = p.match(/^\/journal\/([a-z0-9-]+)\/?$/)) return await articlePage(env, m[1]);
      if (m = p.match(/^\/post-([a-z0-9-]+)\.html$/)) return await articlePage(env, m[1]);
      if (/^\/series(\/|$)/.test(p)) return Response.redirect(url.origin + "/blog", 301);
      if (p === "/small-business-project" || p === "/small-business-project.html") return Response.redirect(url.origin + "/", 301);
      const asset = await env.ASSETS.fetch(request);
      if (p.startsWith("/assets/") && asset.ok) {
        const r = new Response(asset.body, asset);
        r.headers.set("Cache-Control", "public, max-age=31536000, immutable");
        return r;
      }
      return asset;
    } catch (e) {
      return new Response("Server error: " + (e && e.message || e), { status: 500 });
    }
  }
};
// Studio (studio.afterfivefounder.com) saves blog posts through this entry point.
// It is reachable only through a Cloudflare service binding on the Studio Worker, never from the web,
// so it needs no password. Studio signs Emma in with Cloudflare Access before it calls here.
// Studio can save drafts and, when Emma presses Publish in Studio and confirms, make a post live.
// Those posts record approved_by='studio'. Deleting posts stays in /admin.
var STUDIO_MAX_BODY = 1e5;
async function studioPost(env, id) {
  const a = await env.DB.prepare(`SELECT id,slug,title,status,published_at,updated_at FROM articles WHERE id=?`).bind(id).first();
  return a ? { id: a.id, slug: a.slug, title: a.title, status: a.status, published_at: a.published_at, updated_at: a.updated_at, url: SITE + "/blog/" + a.slug } : null;
}
__name(studioPost, "studioPost");
var StudioBlog = class extends WorkerEntrypoint {
  // post: { id?, title, slug?, excerpt?, tag?, body_md, cover_url?, kind?, verified_at? }
  // publish: true makes it live; false keeps it a draft. A live post is never quietly taken down:
  // saving one as a draft is refused, so Emma unpublishes in /admin on purpose.
  async save(post, { publish = false } = {}) {
    const b = post && typeof post === "object" ? post : {};
    if (typeof b.body_md !== "string" || !b.body_md.trim()) return { ok: false, status: 400, error: "Write the post before sending it to the website." };
    if (b.body_md.length > STUDIO_MAX_BODY) return { ok: false, status: 413, error: "This post is too long for the website editor." };
    let id = null;
    if (b.id != null) {
      id = Number(b.id);
      if (!Number.isSafeInteger(id) || id < 1) return { ok: false, status: 400, error: "Unknown website post." };
      const cur = await studioPost(this.env, id);
      if (!cur) return { ok: false, status: 404, error: "That post was deleted on the website. Send it again to create a new one.", gone: true };
      if (cur.status === "published" && !publish) return { ok: false, status: 409, error: "This post is live. Use Update live post, or unpublish it in the website editor first.", post: cur };
    }
    const res = await saveArticle(this.env, {
      title: b.title, slug: b.slug, excerpt: b.excerpt, tag: b.tag, body_md: b.body_md, cover_url: b.cover_url,
      kind: b.kind, verified_at: b.verified_at, status: publish ? "published" : "draft"
    }, id, "studio");
    const out = await res.json();
    if (!res.ok) return { ok: false, status: res.status, error: out.error || "The website could not save this post." };
    return { ok: true, warn: out.warn || "", post: await studioPost(this.env, out.id) };
  }
  async get(id) {
    const n = Number(id);
    if (!Number.isSafeInteger(n) || n < 1) return null;
    const post = await studioPost(this.env, n);
    if (post) post.emailed = await postEmailStatus(this.env, n);
    return post;
  }
  // The email list (mail.js). Studio shows it on its Email list page and emails live posts from the Blog page.
  async subscribers({ limit = 100, offset = 0 } = {}) {
    try {
      return await listSubscribers(this.env, { limit, offset });
    } catch (e) {
      return { ok: false, status: 503, error: "The website couldn't load the email list. If this is new, run migrations/0003_email_list.sql." };
    }
  }
  async removeSubscriber(email) {
    return await removeSubscriber(this.env, email);
  }
  // to: send one test copy to this address instead of the list.
  async emailPost(id, { to = "" } = {}) {
    const n = Number(id);
    if (!Number.isSafeInteger(n) || n < 1) return { ok: false, status: 400, error: "Unknown website post." };
    return await emailPost(this.env, n, { to });
  }
};
__name(StudioBlog, "StudioBlog");
export {
  StudioBlog,
  worker_default as default
};
