// Room theme
(() => {
const css = document.createElement('style');
css.textContent = `
body{background:radial-gradient(1.5px 1.5px at 20% 30%,#fff9,#0000),radial-gradient(1px 1px at 70% 18%,#fff8,#0000),radial-gradient(1.5px 1.5px at 85% 48%,#fff7,#0000),radial-gradient(1px 1px at 40% 58%,#fff6,#0000),radial-gradient(120% 22% at 0 100%,#14207a 60%,#0000 61%),radial-gradient(110% 18% at 100% 100%,#1c3c9c 60%,#0000 61%),linear-gradient(#050a2e,#14248a 48%,#2aa7bd)}
header div{background:#0006;border-radius:30px;padding:6px 16px}
#seats{counter-reset:s -1;row-gap:14px}.seat{counter-increment:s}
.seat:first-child .circle{width:78px;height:78px;box-shadow:0 0 16px #7fe7ff}
.circle{background:#ffffff1c}
#chat::before{content:attr(data-room) " में स्वागत है। सबका सम्मान करें और अच्छे से बात करें।";display:block;width:80%;color:#3ff0e6;background:#0004;border-radius:16px;padding:10px 14px;margin-bottom:8px}
footer button{width:44px;height:44px;padding:0;border-radius:50%;flex:none;background:#0005}`;
document.head.append(css);
})();
