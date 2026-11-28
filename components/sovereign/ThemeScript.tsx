export function ThemeScript() {
  const script = `(function(){
  var LIGHT='ledger',DARK='bedrock',MODES=['light','auto','dark'];
  var mem=null;
  function resolve(m){
    if(m==='light') return LIGHT;
    if(m==='dark') return DARK;
    if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches) return DARK;
    if(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches) return LIGHT;
    var h=new Date().getHours();
    return (h>=19||h<7)?DARK:LIGHT;
  }
  function apply(m){
    var r=resolve(m),el=document.documentElement;
    el.setAttribute('data-theme',r);
    el.setAttribute('data-theme-pair','sovereign');
    el.setAttribute('data-theme-mode',m);
    try{window.dispatchEvent(new CustomEvent('eg-theme-changed',{detail:{mode:m,theme:r}}));}catch(e){}
  }
  function read(){
    try{var s=window.localStorage.getItem('eg-theme-mode');if(s&&MODES.indexOf(s)!==-1)return s;}catch(e){}
    return mem||'auto';
  }
  function write(m){
    mem=m;
    try{window.localStorage.setItem('eg-theme-mode',m);}catch(e){}
  }
  var init=read();
  apply(init);
  if(window.matchMedia){
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){
      if(read()==='auto') apply('auto');
    });
  }
  window.__egTheme={
    read:read,
    cycle:function(){
      var cur=read();
      var next=MODES[(MODES.indexOf(cur)+1)%3];
      write(next);
      apply(next);
      return next;
    }
  };
})();`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
