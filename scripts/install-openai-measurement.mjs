import { readFile, writeFile } from 'node:fs/promises';

// Install tracking only after the existing page-generation scripts finish.
const root = new URL('../', import.meta.url);
const pages = [
  'index.html',
  'personal-trainer-sydney-cbd/index.html',
  'personal-training-over-40-sydney/index.html',
  'online-coaching/index.html',
  'womens-strength-training-sydney/index.html',
  'thank-you/index.html',
];
const snippet = "<script id=\"openai-measurement\">\n(function(){\n  (function(w,d,s,u){\n    if(w.oaiq)return;\n    var q=function(){q.q.push(arguments);};\n    q.q=[];w.oaiq=q;\n    var j=d.createElement(s);j.async=true;j.src=u;\n    var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f);\n  })(window,document,\"script\",\"https://bzrcdn.openai.com/sdk/oaiq.min.js\");\n  var key=\"sbt_openai_consultation_pending\";\n  var isConfirmation=location.pathname.replace(/\\/$/,\"\")===\"/thank-you\";\n  oaiq(\"init\",{pixelId:\"MaHJwoTnjLXdgFXtVGau6j\",debug:true});\n  oaiq(\"measure\",\"page_viewed\",{type:\"contents\",contents:[{\n    id:location.pathname,name:\"Website page\",content_type:\"page\"\n  }]},{opt_out:true});\n  if(isConfirmation){\n    try{\n      var submitted=Number(sessionStorage.getItem(key));\n      sessionStorage.removeItem(key);\n      if(submitted>0 && Date.now()>=submitted && Date.now()-submitted<600000){\n        oaiq(\"measure\",\"lead_created\",{type:\"customer_action\"},{opt_out:true});\n      }\n    }catch(e){}\n  }else{\n    document.addEventListener(\"submit\",function(e){\n      var form=e.target;\n      if(!form || form.tagName!==\"FORM\" || e.defaultPrevented)return;\n      if(form.getAttribute(\"name\")!==\"consultation\")return;\n      if(new URL(form.action,location.href).pathname.replace(/\\/$/,\"\")!==\"/thank-you\")return;\n      try{sessionStorage.setItem(key,String(Date.now()));}catch(e){}\n    },false);\n  }\n})();\n</script>";
const changes = [];
for (const path of pages) {
  const url = new URL(path,root);
  const original = await readFile(url,'utf8');
  if (original.includes('id="openai-measurement"')) continue;
  if (/bzrcdn\.openai\.com\/sdk\/oaiq|\boaiq\s*\(/.test(original)) {
    console.warn('Existing OpenAI tracking found; skipping to avoid duplicates: '+path);
    continue;
  }
  const anchor = /<head(?:\s[^>]*)?>/i;
  if (!anchor.test(original)) throw new Error('Missing head: '+path);
  const updated=original.replace(anchor,match=>match+'\n'+snippet+'\n');
  if(updated.replace('\n'+snippet+'\n','')!==original)throw new Error('Unexpected page change: '+path);
  changes.push({url,updated,path});
}
for(const {url,updated,path} of changes){
  await writeFile(url,updated,'utf8');
  console.log('OpenAI measurement installed: '+path);
}
