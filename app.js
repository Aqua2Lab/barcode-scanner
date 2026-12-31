// Unified Varsa Group inventory counter. Cashiers pick Thomasville Chevron or Thomasville Outrun on page 1.
var STORE_LABEL = '';
var STORE_NAME = '';
var COUNT_STORES = {
  Chevron: { label: 'Chevron', name: 'Thomasville Chevron', banner: 'You are counting for Thomasville Chevron' },
  Outrun: { label: 'Outrun', name: 'Thomasville Outrun', banner: 'You are counting for Thomasville Outrun' }
};
(function () {
  document.title = 'Varsa Group Inventory Count';
  var html = "\n\n<section id=\"p1\" class=\"page on\">\n  <div class=\"brand\"><span class=\"badge\">Varsa Group</span><span class=\"brandname\">Inventory Count</span><a class=\"help-link\" id=\"helpLink\" href=\"training.html\" aria-label=\"Help\">Help</a></div>\n  <div class=\"logo\">📦</div>\n  <h1>Inventory Count</h1>\n  <p>Pick the store you are counting for, enter your name, then scan each product's barcode to the inventory sheet.</p>\n  <label>Which store are you counting for?</label>\n  <div class=\"count-stores\" role=\"group\" aria-label=\"Store\">\n    <button type=\"button\" class=\"btn count-store chevron\" id=\"storeChevron\" data-store=\"Chevron\" aria-pressed=\"false\">Thomasville Chevron</button>\n    <button type=\"button\" class=\"btn count-store outrun\" id=\"storeOutrun\" data-store=\"Outrun\" aria-pressed=\"false\">Thomasville Outrun</button>\n  </div>\n  <label for=\"cashier\">Cashier name</label>\n  <input id=\"cashier\" type=\"text\" autocomplete=\"off\" placeholder=\"Your name\">\n  <a class=\"btn reset photo-link\" id=\"photoLink\" href=\"item-photo.html\">📷 Photo an item</a>\n  <a class=\"btn reset help-btn\" id=\"trainingLink\" href=\"training.html\">Help</a>\n  <div class=\"card\">\n    <ul class=\"steps\">\n      <li><b>1</b><span>Tap the store, then tap <strong>Next</strong> to start counting the inventory.</span></li>\n      <li><b>2</b><span>When your phone asks, tap <strong>Allow</strong> so the camera can scan barcodes.</span></li>\n      <li><b>3</b><span><strong>Step 1:</strong> point the camera at the barcode. You'll hear a beep and the UPC locks. If a pack won't scan, or the page says the code is not in the store list, tap <strong>Type UPC instead</strong>. If a product has no barcode, tap <strong>No barcode</strong>.</span></li>\n      <li><b>4</b><span><strong>Step 2:</strong> check the product name, add shelf, stock, and order counts, then tap <strong>Save</strong>.</span></li>\n    </ul>\n  </div>\n  <div id=\"p1st\"></div>\n  <p style=\"text-align:center;margin-top:18px\">👉 Click <strong>Next</strong> to count the inventory</p>\n  <button class=\"btn go\" onclick=\"start()\">Next →</button>\n</section>\n\n<section id=\"p2\" class=\"page\">\n  <div id=\"storeBanner\" class=\"store-banner\" hidden>\n    <div class=\"store-banner-text\" id=\"storeBannerText\"></div>\n    <a class=\"help-link help-link-banner\" id=\"helpLinkCount\" href=\"training.html\" aria-label=\"Help\">Help</a>\n    <button type=\"button\" class=\"btn store-change\" onclick=\"changeStore()\">Change store</button>\n  </div>\n  <div class=\"cam\" id=\"cam\"><video id=\"v\" playsinline muted autoplay></video><div class=\"frame\"></div><div class=\"laser\"></div></div>\n  <div id=\"code\">Point the camera at a barcode</div>\n  <div id=\"upc\"></div>\n  <button class=\"btn reset\" id=\"manualBtn\" type=\"button\" onclick=\"toggleManual()\">Type UPC instead</button>\n  <button class=\"btn reset\" id=\"noBarcodeBtn\" type=\"button\" onclick=\"startNoBarcode()\">No barcode</button>\n  <div id=\"manualBox\">\n    <label for=\"manualUpc\">Digits printed under the barcode</label>\n    <input id=\"manualUpc\" inputmode=\"numeric\" autocomplete=\"off\" enterkeyhint=\"done\" placeholder=\"02896223 or 028200009623\">\n    <button class=\"btn save\" type=\"button\" onclick=\"useManual()\">Use this UPC</button>\n  </div>\n  <input id=\"countPhotoInput\" type=\"file\" accept=\"image/*\" capture=\"environment\">\n  <div class=\"card count-card\">\n    <div id=\"noBarcodeNote\" class=\"flag-note\" hidden>NO BARCODE. Take one photo of the product, then enter the count. The manager will make a barcode for it.</div>\n    <div id=\"noBarcodeBox\" class=\"no-barcode-box\" hidden>\n      <button class=\"btn go photo-btn\" id=\"takeCountPhoto\" type=\"button\" onclick=\"takeCountPhoto()\">Take photo</button>\n      <div id=\"countThumbs\" class=\"thumbs\"></div>\n    </div>\n    <div id=\"newItemNote\" class=\"flag-note new-item\" hidden>NEW ITEM. Type the name from the label. A manager will add it to Modisoft.</div>\n    <div id=\"foundName\" class=\"found-name\" hidden></div>\n    <div id=\"retailPrice\" class=\"retail-price\" hidden></div>\n    <label for=\"name\" id=\"nameLabel\">Product name</label>\n    <div class=\"name-row\">\n      <input id=\"name\" placeholder=\"Product name\" autocomplete=\"off\">\n      <button class=\"btn mic\" id=\"micBtn\" type=\"button\" onclick=\"toggleMic()\" aria-label=\"Speak product name\">🎤</button>\n    </div>\n    <div id=\"micNote\" class=\"mic-note\" hidden></div>\n    <button class=\"btn ocr\" id=\"ocrBtn\" onclick=\"toggleOcr()\">📷 Read name from label</button>\n    <div class=\"ocrbox\" id=\"ocrBox\"><div style=\"font-size:14px;font-weight:800;margin-bottom:4px\">Point the camera at the product name</div>Fit the name inside the blue box. Tap <b>Done</b> when it looks right.<button class=\"btn cap\" onclick=\"ocrCapture()\">📸 Capture name now</button><div id=\"ocrSt\" style=\"margin-top:6px;opacity:.85\"></div></div>\n    <button class=\"btn reset\" id=\"optionalPhotoBtn\" type=\"button\" onclick=\"takeCountPhoto()\" hidden>Add a photo (optional)</button>\n    <div id=\"optionalThumbs\" class=\"thumbs\"></div>\n    <div id=\"lastCount\" class=\"last-count\" hidden></div>\n    <div id=\"lookupNote\" class=\"lookup-note\" hidden></div>\n    <p class=\"qty-note\">Count items, not cartons. A carton of 10 = 10.</p>\n    <div class=\"row qty-row\">\n      <div><label for=\"shelf\" id=\"shelfLabel\">Shelf qty</label><input id=\"shelf\" type=\"number\" min=\"0\" step=\"1\" inputmode=\"numeric\" placeholder=\"0\"></div>\n      <div><label for=\"stock\" id=\"stockLabel\">Stock qty</label><input id=\"stock\" type=\"number\" min=\"0\" step=\"1\" inputmode=\"numeric\" placeholder=\"0\"></div>\n      <div><label for=\"order\" id=\"orderLabel\">Order qty</label><input id=\"order\" type=\"number\" min=\"0\" step=\"1\" inputmode=\"numeric\" placeholder=\"0\"></div>\n    </div>\n    <label for=\"comment\" id=\"commentLabel\">Comment (optional)</label>\n    <input id=\"comment\" placeholder=\"Optional\">\n    <button class=\"btn save\" onclick=\"save()\">Save ✓</button>\n    <button class=\"btn reset\" onclick=\"resetScan()\">↺ Reset scan</button>\n    <div id=\"st\"></div>\n  </div>\n</section>\n\n";
  document.body.insertAdjacentHTML('afterbegin', html);
})();
const SHEET_URL='https://script.google.com/macros/s/AKfycbzBJ1M9Cu3l9e_PhcxyTLBwOdkX5-cwsnXQ-Z8P-ZX9c_gDtYJ0LoM-pIS6VtvDzL0/exec';
const $=id=>document.getElementById(id);
let reader,code="",scanT=0,actx,scanStream=null,scanGen=0,scanTimer=0,scanMiss=0,detectorPromise=null,lookupGen=0,scanConfirm=null;
function getScanConfirm(){if(!scanConfirm&&window.ScannerKit&&ScannerKit.createScanConfirmer)scanConfirm=ScannerKit.createScanConfirmer(3);return scanConfirm;}
function resetScanConfirm(){if(scanConfirm)scanConfirm.reset();}
var catalogFailed=false;
function catalogCameraMatch(info){
  if(!window.ProductCatalog||catalogFailed)return true;
  if(!productIndex)return null;
  return !!ProductCatalog.lookupItemInfo(productIndex,info);}
function considerCameraHit(info){const confirmer=getScanConfirm();
  if(!confirmer){if(info&&info.code)lockCode(info);return;}
  if(!info||!info.code){confirmer.reset();if(!code&&$('code')&&/Hold steady|Not in the store list/.test(String($('code').textContent||'')))$('code').innerHTML='Point the camera at a barcode';return;}
  const locked=confirmer.push(info);
  if(!locked){if(!code&&$('code'))$('code').textContent='Hold steady on the barcode';return;}
  const known=catalogCameraMatch(locked);
  if(known===null){if(!code&&$('code'))$('code').textContent='Hold steady on the barcode';return;}
  if(!known){confirmer.reset();if(!code&&$('code'))$('code').textContent='Not in the store list. Type the UPC printed under the barcode.';return;}
  lockCode(locked);}
const grabCanvas=document.createElement('canvas'),grabCtx=grabCanvas.getContext('2d',{willReadFrequently:true});
function beep(){try{const o=actx.createOscillator(),g=actx.createGain();o.type='square';o.frequency.value=1800;g.gain.setValueAtTime(.25,actx.currentTime);g.gain.exponentialRampToValueAtTime(.001,actx.currentTime+.15);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.15);}catch(e){} if(navigator.vibrate)navigator.vibrate(80);}
function start(){if(!STORE_LABEL){if($('p1st'))$('p1st').textContent='Pick Thomasville Chevron or Thomasville Outrun first';return;}
  rememberCashier();actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume();
  $('p1').classList.remove('on');$('p2').classList.add('on');if(window.scrollTo)window.scrollTo(0,0);scan();loadOcr().catch(()=>{});}
function stopScanCamera(){scanGen++;if(scanTimer){clearTimeout(scanTimer);scanTimer=0;}
  if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null;}
  const v=$('v');if(v.srcObject)v.srcObject=null;}
async function openScanCamera(){
  const attempts=[
    {video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080},advanced:[{focusMode:'continuous'}]},audio:false},
    {video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false},
    {video:{facingMode:'environment'},audio:false}
  ];
  let stream,err;
  for(const c of attempts){try{stream=await navigator.mediaDevices.getUserMedia(c);break;}catch(e){err=e;}}
  if(!stream)throw err||new Error('camera');
  const track=stream.getVideoTracks()[0];
  try{const caps=track.getCapabilities?track.getCapabilities():{};
    if(caps.focusMode&&caps.focusMode.indexOf('continuous')>=0)await track.applyConstraints({advanced:[{focusMode:'continuous'}]});
  }catch(e){}
  return stream;}
function ensureDetector(){if(!('BarcodeDetector' in window))return Promise.resolve(null);
  if(!detectorPromise)detectorPromise=(async()=>{try{
    const want=['upc_e','upc_a','ean_13','ean_8'];let formats=want;
    if(BarcodeDetector.getSupportedFormats){const ok=await BarcodeDetector.getSupportedFormats();formats=want.filter(f=>ok.indexOf(f)>=0);}
    if(!formats.length)return null;return new BarcodeDetector({formats});
  }catch(e){return null;}})();
  return detectorPromise;}
// Map the on-screen guide (a little padded, so quiet zones stay in frame) back onto the camera pixels.
function guideImage(v){const W=v.videoWidth,H=v.videoHeight;if(!W||!H)return null;
  const vr=v.getBoundingClientRect(),fr=document.querySelector('#cam .frame').getBoundingClientRect();
  const k=Math.max(vr.width/W,vr.height/H),ox=(vr.width-W*k)/2,oy=(vr.height-H*k)/2;
  const padX=fr.width*.12,padY=fr.height*.22;
  let sx=(fr.left-vr.left-padX-ox)/k,sy=(fr.top-vr.top-padY-oy)/k,sw=(fr.width+padX*2)/k,sh=(fr.height+padY*2)/k;
  sx=Math.max(0,sx);sy=Math.max(0,sy);sw=Math.min(W-sx,sw);sh=Math.min(H-sy,sh);
  if(sw<24||sh<24)return null;
  const dw=Math.round(sw),dh=Math.round(sh);
  grabCanvas.width=dw;grabCanvas.height=dh;grabCtx.imageSmoothingEnabled=false;
  grabCtx.drawImage(v,sx,sy,sw,sh,0,0,dw,dh);
  const img=grabCtx.getImageData(0,0,dw,dh);return {data:img.data,width:dw,height:dh};}
function fullImage(v){const W=v.videoWidth,H=v.videoHeight;if(!W||!H)return null;
  const scale=Math.min(1,1280/Math.max(W,H)),dw=Math.round(W*scale),dh=Math.round(H*scale);
  grabCanvas.width=dw;grabCanvas.height=dh;grabCtx.imageSmoothingEnabled=scale===1?false:true;
  grabCtx.drawImage(v,0,0,dw,dh);const img=grabCtx.getImageData(0,0,dw,dh);return {data:img.data,width:dw,height:dh};}
function showUpc(info){const upc=$('upc');upc.textContent='';
  const main=document.createElement('div');main.textContent=info.upca||info.code;upc.appendChild(main);
  if(info.upce&&info.upca){const sub=document.createElement('div');sub.className='sub';sub.textContent='UPC-E '+info.upce;upc.appendChild(sub);}}
function lockCode(info){if(!info||!info.code||code)return;
  code=info.code;scanT=performance.now();beep();stopScanCamera();
  $('cam').classList.add('locked');if($('p2'))$('p2').classList.add('count-locked');
  $('code').innerHTML='<span class="pill">✓ UPC LOCKED</span>';showUpc(info);
  $('st').textContent=info.unverified?'Check digit not verified. Saving exactly what you typed.':'';
  fillProductName(info);
  lookupPreviousScan();}
async function readFrame(v,gen){if(gen!==scanGen||code)return;
  try{const det=await ensureDetector();
    if(gen!==scanGen||code)return;
    if(det){const found=await det.detect(v);
      if(found&&found.length){const info=ScannerKit.normalizeBarcode(found[0].rawValue,found[0].format);if(info&&info.code){considerCameraHit(info);return;}}}
  }catch(e){}
  if(typeof ZXing==='undefined'||!window.ScannerKit){considerCameraHit(null);return;}
  scanMiss++;
  const sideways=scanMiss%2===0, thorough=scanMiss%4===0;
  let hit=null;
  try{const g=guideImage(v);if(g)hit=ScannerKit.decodeScanImage(ZXing,g.data,g.width,g.height,{rotate:sideways,thorough:thorough});
    if(!hit&&!thorough&&scanMiss%5===0){const f=fullImage(v);if(f)hit=ScannerKit.decodeScanImage(ZXing,f.data,f.width,f.height,{rotate:true,thorough:false});}
  }catch(e){console.warn('scan',e);}
  if(gen!==scanGen||code)return;
  if(hit)considerCameraHit(hit);else considerCameraHit(null);}
function pump(gen){if(gen!==scanGen||code)return;const v=$('v');
  if(v.videoWidth){readFrame(v,gen).then(()=>{if(gen===scanGen&&!code)scanTimer=setTimeout(()=>pump(gen),160);});return;}
  scanTimer=setTimeout(()=>pump(gen),120);}
function scan(){stopScanCamera();if(reader){try{reader.reset();}catch(e){}}
  code='';scanMiss=0;lookupGen++;resetScanConfirm();resetCurrentUi();clearFoundName();clearCountPhoto();clearNewItem();clearNoBarcode();stopMic();$('cam').classList.remove('locked');if($('p2')){$('p2').classList.remove('count-locked');$('p2').classList.remove('no-barcode');}
  $('code').innerHTML='Point the camera at a barcode';$('upc').textContent='';
  if($('manualBtn'))$('manualBtn').hidden=false;if($('noBarcodeBtn'))$('noBarcodeBtn').hidden=false;
  const gen=scanGen;
  openScanCamera().then(stream=>{if(gen!==scanGen){stream.getTracks().forEach(t=>t.stop());return;}
    scanStream=stream;const v=$('v');v.playsInline=true;v.srcObject=stream;return v.play();
  }).then(()=>{if(gen===scanGen)pump(gen);}).catch(()=>{if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null;}
    $('code').textContent='Camera blocked. Allow camera access in your browser settings and reload.';});}
function toggleManual(){const box=$('manualBox'),open=box.style.display!=='block';
  box.style.display=open?'block':'none';$('manualBtn').textContent=open?'Hide typed UPC':'Type UPC instead';
  if(open)$('manualUpc').focus();}
function useManual(){const info=ScannerKit.interpretManual($('manualUpc').value);
  if(!info){$('st').textContent='Type the digits under the barcode';$('manualUpc').focus();return;}
  $('manualBox').style.display='none';$('manualBtn').textContent='Type UPC instead';$('manualUpc').value='';
  if(ocrOn){code=info.code;showUpc(info);$('st').textContent=info.unverified?'Check digit not verified. Saving exactly what you typed.':'';fillProductName(info);lookupPreviousScan();return;}
  if(code)code='';
  lockCode(info);}
let ocrOn=false,ocrStream=null,worker=null,workerP=null,ocrRun=0,ocrScale=0,ocrHist=[],ocrBest=null,ocrUserEdit=false,ocrFrame=0,ocrBusy=false;
const OCR_WL="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 &'-.%/";
// Load the text reader once (started early, on Next, so step 2 is ready sooner)
function loadOcr(){if(worker)return Promise.resolve(worker);if(workerP)return workerP;
  if(typeof Tesseract==='undefined')return Promise.reject(new Error('Tesseract script not loaded'));
  workerP=Promise.race([(async()=>{const w=await Tesseract.createWorker('eng',1);
      await w.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1',tessedit_char_whitelist:OCR_WL,user_defined_dpi:'300'});worker=w;return w;})(),
    new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),60000))]).catch(e=>{workerP=null;throw e;});
  return workerP;}
async function toggleOcr(){if(ocrOn){stopOcr();return;}
  stopScanCamera();if(reader){try{reader.reset();}catch(e){}}ocrOn=true;const run=++ocrRun;ocrHist=[];ocrBest=null;ocrUserEdit=false;ocrFrame=0;
  $('ocrBtn').textContent='✓ Done';$('ocrBox').style.display='block';$('cam').classList.remove('locked');$('cam').classList.add('ocring');$('code').innerHTML='<span class="pill">✓ UPC LOCKED</span> <b>Step 2:</b> point at the product name';
  const v=$('v');
  try{ocrStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1920},height:{ideal:1080},advanced:[{focusMode:'continuous'}]}})
      .catch(()=>navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}));
    if(!ocrOn||run!==ocrRun){ocrStream.getTracks().forEach(t=>t.stop());return;}
    const tr=ocrStream.getVideoTracks()[0];try{const cap=tr.getCapabilities?tr.getCapabilities():{};if(cap.focusMode&&cap.focusMode.includes('continuous'))await tr.applyConstraints({advanced:[{focusMode:'continuous'}]});}catch(e){}
    v.srcObject=ocrStream;await v.play().catch(()=>{});
    for(let i=0;i<50&&!v.videoWidth;i++)await new Promise(r=>setTimeout(r,100));}
  catch(e){$('ocrSt').textContent='Camera blocked. Allow camera access and try again.';stopOcr();return;}
  if(!worker){$('ocrSt').textContent='Loading text reader (first time only)...';
    try{await loadOcr();}catch(e){if(run===ocrRun&&ocrOn){$('ocrSt').innerHTML='⚠️ The text reader could not load. Check your internet and tap Read name again, or just type the name.';
      ocrOn=false;if(ocrStream){ocrStream.getTracks().forEach(t=>t.stop());ocrStream=null;}$('ocrBtn').textContent='📷 Read name from label';$('cam').classList.remove('ocring');if(code)$('cam').classList.add('locked');}return;}}
  if(run!==ocrRun||!ocrOn)return;
  $('ocrSt').textContent='Fit the product name inside the box and hold steady...';ocrLoop(run);}
// Crop exactly the on-screen guide box (accounts for object-fit:cover), scale, and clean up the pixels
function grabGuide(v,scaleOverride){const W=v.videoWidth,H=v.videoHeight;if(!W||!H)return null;
  const vr=v.getBoundingClientRect(),fr=document.querySelector('#cam .frame').getBoundingClientRect();
  const k=Math.max(vr.width/W,vr.height/H),ox=(vr.width-W*k)/2,oy=(vr.height-H*k)/2;
  let sx=(fr.left-vr.left-ox)/k,sy=(fr.top-vr.top-oy)/k,sw=fr.width/k,sh=fr.height/k;
  const px=sw*.04,py=sh*.08;sx=Math.max(0,sx-px);sy=Math.max(0,sy-py);sw=Math.min(W-sx,sw+2*px);sh=Math.min(H-sy,sh+2*py);
  let s=scaleOverride||ocrScale||Math.min(220/sh,1600/sw);s=Math.max(.4,Math.min(s,3,1800/sw,800/sh));
  const cw=Math.round(sw*s),ch=Math.round(sh*s),c=document.createElement('canvas');c.width=cw;c.height=ch;
  const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(v,sx,sy,sw,sh,0,0,cw,ch);
  return {c,x,s,cw,ch};}
function prep(g,mode){const {x,cw,ch}=g,id=x.getImageData(0,0,cw,ch),d=id.data,n=cw*ch,y=new Float32Array(n),hist=new Uint32Array(256);
  for(let i=0,j=0;i<n;i++,j+=4){const l=.299*d[j]+.587*d[j+1]+.114*d[j+2];y[i]=l;hist[l|0]++;}
  let lo=0,hi=255,acc=0;for(;lo<255&&(acc+=hist[lo])<n*.01;lo++);acc=0;for(;hi>0&&(acc+=hist[hi])<n*.01;hi--);const rg=Math.max(1,hi-lo);
  for(let i=0;i<n;i++){const t=(y[i]-lo)*255/rg;y[i]=t<0?0:t>255?255:t;}
  // unsharp mask (3x3) to fight focus blur
  const z=new Float32Array(n);for(let r=0;r<ch;r++)for(let q=0;q<cw;q++){const i=r*cw+q;if(r===0||q===0||r===ch-1||q===cw-1){z[i]=y[i];continue;}
    const b=(y[i-1]+y[i+1]+y[i-cw]+y[i+cw]+y[i-cw-1]+y[i-cw+1]+y[i+cw-1]+y[i+cw+1]+y[i])/9,t=y[i]+1.2*(y[i]-b);z[i]=t<0?0:t>255?255:t;}
  // Otsu threshold
  const h2=new Uint32Array(256);for(let i=0;i<n;i++)h2[z[i]|0]++;let sum=0;for(let i=0;i<256;i++)sum+=i*h2[i];
  let sB=0,wB=0,best=0,th=128;for(let i=0;i<256;i++){wB+=h2[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*h2[i];const mB=sB/wB,mF=(sum-sB)/wF,b=wB*wF*(mB-mF)*(mB-mF);if(b>best){best=b;th=i;}}
  // polarity: text is the minority class; also check the border. Make it dark text on white.
  let dark=0,bd=0,bt=0;for(let i=0;i<n;i++)if(z[i]<th)dark++;
  for(let q=0;q<cw;q+=2){bt+=2;if(z[q]<th)bd++;if(z[(ch-1)*cw+q]<th)bd++;}for(let r=0;r<ch;r+=2){bt+=2;if(z[r*cw]<th)bd++;if(z[r*cw+cw-1]<th)bd++;}
  const inv=(dark/n+bd/bt)/2>.5;
  let out;if(mode==='bin'){// adaptive (local mean) threshold handles gradients/glare
    const ii=new Float64Array((cw+1)*(ch+1));for(let r=0;r<ch;r++){let rs=0;for(let q=0;q<cw;q++){rs+=z[r*cw+q];ii[(r+1)*(cw+1)+q+1]=ii[r*(cw+1)+q+1]+rs;}}
    const R=Math.max(8,Math.round(Math.min(cw,ch)/6));out=new Uint8ClampedArray(n);
    for(let r=0;r<ch;r++){const r0=Math.max(0,r-R),r1=Math.min(ch,r+R+1);for(let q=0;q<cw;q++){const q0=Math.max(0,q-R),q1=Math.min(cw,q+R+1);
      const m=(ii[r1*(cw+1)+q1]-ii[r0*(cw+1)+q1]-ii[r1*(cw+1)+q0]+ii[r0*(cw+1)+q0])/((r1-r0)*(q1-q0)),v=z[r*cw+q];
      const fg=inv?v>m+12:v<m-12;out[r*cw+q]=fg?0:255;}}}
  for(let i=0,j=0;i<n;i++,j+=4){const v=out?out[i]:(inv?255-z[i]:z[i]);d[j]=d[j+1]=d[j+2]=v;d[j+3]=255;}
  x.putImageData(id,0,0);return g.c;}
function ocrWords(data){if(data.words&&data.words.length)return data.words;const w=[];(data.blocks||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>(l.words||[]).forEach(x=>w.push(x)))));return w;}
// Keep confident words, group into text lines, prefer the biggest line(s) = usually the product name
function wordList(data,minConf){const ws=[];for(const w of ocrWords(data)){const t=(w.text||'').replace(/[^A-Za-z0-9 &'.%\/-]/g,'').trim(),b=w.bbox,h=b.y1-b.y0;
    if(!t||w.confidence<minConf||h<6)continue;const al=(t.match(/[A-Za-z0-9]/g)||[]).length;if(!al&&t!=='&')continue;if(t.length===1&&w.confidence<80&&t!=='&'&&!/^[AI0-9]$/.test(t))continue;
    ws.push({t,h,cy:(b.y0+b.y1)/2,x:b.x0,x1:b.x1,y0:b.y0,y1:b.y1,c:w.confidence,al});}return ws;}
function groupLines(ws){ws.sort((a,b)=>a.cy-b.cy);const L=[];
  for(const w of ws){let g=L.find(l=>Math.abs(l.cy-w.cy)<l.h*.5&&w.h/l.h>.6&&w.h/l.h<1.6);if(!g){g={ws:[],cy:w.cy,h:w.h};L.push(g);}g.ws.push(w);
    g.cy=g.ws.reduce((s,x)=>s+x.cy,0)/g.ws.length;const hs=g.ws.map(x=>x.h).sort((a,b)=>a-b);g.h=hs[hs.length>>1];}
  L.forEach(l=>{l.ws.sort((a,b)=>a.x-b.x);l.c=l.ws.reduce((s,x)=>s+x.c,0)/l.ws.length;l.al=l.ws.reduce((s,x)=>s+x.al,0);l.score=l.h*(l.c/100);
    l.x0=Math.min(...l.ws.map(w=>w.x));l.x1=Math.max(...l.ws.map(w=>w.x1));l.y0=Math.min(...l.ws.map(w=>w.y0));l.y1=Math.max(...l.ws.map(w=>w.y1));});return L;}
function pickName(data){const ws=wordList(data,55);if(!ws.length)return null;
  const ok=groupLines(ws).filter(l=>l.al>=3&&l.c>=60);if(!ok.length)return null;ok.sort((a,b)=>b.score-a.score);const top=ok[0];
  const pick=ok.filter(l=>l===top||(l.h>=top.h*.7&&Math.abs(l.cy-top.cy)<top.h*2.6)).sort((a,b)=>a.cy-b.cy);
  const text=pick.map(l=>l.ws.map(w=>w.t).join(' ')).join(' ').replace(/\s+/g,' ').trim();
  return {text,conf:pick.reduce((s,l)=>s+l.c,0)/pick.length,h:top.h,lines:pick.length,
    box:{x0:Math.min(...pick.map(l=>l.x0)),x1:Math.max(...pick.map(l=>l.x1)),y0:Math.min(...pick.map(l=>l.y0)),y1:Math.max(...pick.map(l=>l.y1))}};}
const clean=t=>t.replace(/\s+/g,' ').trim();
// Pass 1 (sparse text) finds where the biggest text is; pass 2 re-reads just that line strip as a single line, so words crossed by graphics aren't dropped
async function ocrOnce(v,mode,psm){const g=grabGuide(v);if(!g)return null;const c=prep(g,mode);
  await worker.setParameters({tessedit_pageseg_mode:psm});const r=await worker.recognize(c,{},{text:true,blocks:true,hocr:false,tsv:false});
  const p=pickName(r.data);if(!p)return null;p.mode=mode;p.psm=psm;p.s=g.s;
  try{const h=p.h,b=p.box,x0=Math.max(0,b.x0-h*3),x1=Math.min(c.width,b.x1+h*3),y0=Math.max(0,b.y0-h*.35),y1=Math.min(c.height,b.y1+h*.35);
    const lc=document.createElement('canvas');lc.width=Math.round(x1-x0);lc.height=Math.round(y1-y0);lc.getContext('2d').drawImage(c,x0,y0,x1-x0,y1-y0,0,0,lc.width,lc.height);
    await worker.setParameters({tessedit_pageseg_mode:p.lines>1?'6':'7'});const r2=await worker.recognize(lc,{},{text:true,blocks:true,hocr:false,tsv:false});
    const w2=wordList(r2.data,0).filter(w=>w.h>=h*.55);
    if(w2.length){const L2=groupLines(w2).filter(l=>l.h>=h*.7).sort((a,b)=>a.cy-b.cy);let t2=clean(L2.map(l=>l.ws.map(w=>w.t).join(' ')).join(' '));const c2=w2.reduce((s,w)=>s+w.c,0)/w2.length;
      if(!p.text.includes('-'))t2=clean(t2.replace(/-/g,' '));
      const an=t=>t.toLowerCase().replace(/[^a-z0-9]/g,''),a1=an(p.text),a2=an(t2);
      // accept the line re-read if it's confident, or if it contains every pass-1 word in order (just more complete)
      let i=0;const inOrder=wset(p.text).every(w=>{const j=a2.indexOf(w,i);if(j<0)return false;i=j+w.length;return true;});
      if(a2.length>=a1.length&&a2.length<=a1.length*2+4&&(c2>=55||inOrder)){p.text=t2;p.two=1;}}}catch(e){}
  return p;}
function adaptScale(p){if(!p||!p.h)return;const want=48,ns=p.s*want/p.h;ocrScale=Math.max(.5,Math.min(3,ns));}
function showName(p,final){if(!p||ocrUserEdit)return;$('name').value=p.text.slice(0,80);$('ocrSt').textContent=(final?'Captured: "':'Got: "')+p.text.slice(0,80)+'" — tap Done if right';}
// Stabilize: vote across recent frames (a reading also backs any longer reading that contains it), bigger + more confident text weighs more
const wset=t=>t.toLowerCase().split(/\s+/).map(w=>w.replace(/[^a-z0-9]/g,'')).filter(Boolean);
function vote(){const hs=ocrHist.filter(Boolean);let best=null;
  for(const p of hs){const W=wset(p.text);let sc=0,n=0;for(const q of hs){const Q=wset(q.text);if(Q.length&&Q.every(w=>W.includes(w))){sc+=q.conf*q.h;n++;}}
    if(!best||sc>best.sc||(sc===best.sc&&p.text.length>best.text.length))best={...p,sc,n};}return best;}
// Live mode: show the reading only once it repeats or is very confident (no flicker)
async function ocrLoop(run){const v=$('v');
  while(ocrOn&&run===ocrRun){if(v.videoWidth&&!ocrBusy){ocrBusy=true;ocrFrame++;
      try{const p=await ocrOnce(v,'gray','11');if(run!==ocrRun||!ocrOn)break;
        ocrHist.push(p);if(ocrHist.length>8)ocrHist.shift();if(p)adaptScale(p);
        const b=vote();if(b&&(b.n>=2||b.conf>=88)){if(!ocrBest||ocrBest.text!==b.text){ocrBest=b;showName(b);}}
        else if(!ocrBest)$('ocrSt').textContent=p?'Reading... hold steady':'No clear text yet. Fit the name in the box, move closer, avoid glare.';}
      catch(e){console.warn('OCR',e);}finally{ocrBusy=false;}}
    await new Promise(r=>setTimeout(r,150));}}
// Capture: one read of the current frame now (falls back to adaptive threshold for glare/gradients)
async function ocrCapture(){if(!ocrOn||!worker)return;const v=$('v'),run=ocrRun;$('ocrSt').textContent='Capturing...';
  while(ocrBusy)await new Promise(r=>setTimeout(r,50));ocrBusy=true;let best=null;
  try{for(const m of ['gray','bin']){const p=await ocrOnce(v,m,'11');if(p&&(!best||p.conf*Math.sqrt(p.h)>best.conf*Math.sqrt(best.h)))best=p;if(best&&best.conf>=75)break;}}catch(e){console.warn('OCR',e);}finally{ocrBusy=false;}
  if(run!==ocrRun)return;if(best){ocrUserEdit=false;ocrBest=best;ocrHist.push(best,best);showName(best,true);}else $('ocrSt').textContent='Could not read it. Move closer so the name fills the box, then tap Capture again.';}
function stopOcr(){ocrOn=false;ocrRun++;if(ocrStream){ocrStream.getTracks().forEach(t=>t.stop());ocrStream=null;}
  $('ocrBtn').textContent='📷 Read name from label';$('ocrBox').style.display='none';$('cam').classList.remove('ocring');if(code){$('cam').classList.add('locked');$('code').innerHTML='<span class="pill">✓ UPC LOCKED</span> Confirm the name and tap Submit';}$('name').focus();}
function clearFields(){['name','shelf','stock','order','comment'].forEach(f=>{if($(f))$(f).value='';});resetCurrentUi();clearFoundName();}
function resetScan(){if(ocrOn)stopOcr();stopMic();if(reader){try{reader.reset();}catch(e){}}lookupGen++;clearFields();$('st').textContent='';$('manualUpc').value='';scan();}
var noBarcodeOn=false,newItemOn=false,countPhoto=null,countPhotoId='';
const COUNT_PHOTO_SIDE=1280,COUNT_PHOTO_QUALITY=0.7;
function newCountId(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID().replace(/-/g,'');
  var text='';for(var i=0;i<32;i++)text+=Math.floor(Math.random()*16).toString(16);return text;}
function clearCountPhoto(){countPhoto=null;countPhotoId='';
  if($('countThumbs'))$('countThumbs').innerHTML='';if($('optionalThumbs'))$('optionalThumbs').innerHTML='';
  if($('countPhotoInput'))$('countPhotoInput').value='';
  if($('takeCountPhoto'))$('takeCountPhoto').hidden=false;if($('optionalPhotoBtn'))$('optionalPhotoBtn').textContent='Add a photo (optional)';}
function renderCountPhoto(){var box=noBarcodeOn?$('countThumbs'):$('optionalThumbs');if(!box)return;box.innerHTML='';
  if(!countPhoto){if($('takeCountPhoto'))$('takeCountPhoto').hidden=false;return;}
  var wrap=document.createElement('div');wrap.className='thumb';
  var img=document.createElement('img');img.src=countPhoto.dataUrl;img.alt='Product photo';
  var remove=document.createElement('button');remove.type='button';remove.className='thumb-x';remove.setAttribute('aria-label','Remove photo');remove.textContent='×';
  remove.addEventListener('click',function(){clearCountPhoto();renderCountPhoto();});
  wrap.appendChild(img);wrap.appendChild(remove);box.appendChild(wrap);
  if($('takeCountPhoto'))$('takeCountPhoto').hidden=true;
  if($('optionalPhotoBtn')&&!noBarcodeOn)$('optionalPhotoBtn').textContent='Retake photo';}
function compressCountFile(file){return new Promise(function(resolve,reject){
  if(!file||(file.type&&!/^image\//.test(file.type))){reject(new Error('image'));return;}
  var url=URL.createObjectURL(file);var image=new Image();
  image.onload=function(){URL.revokeObjectURL(url);
    var scale=Math.min(1,COUNT_PHOTO_SIDE/Math.max(image.width,image.height,1));
    var canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    var dataUrl=canvas.toDataURL('image/jpeg',COUNT_PHOTO_QUALITY);
    resolve({dataUrl:dataUrl,data:dataUrl.split(',')[1]||''});};
  image.onerror=function(){URL.revokeObjectURL(url);reject(new Error('image'));};
  image.src=url;});}
function takeCountPhoto(){if($('countPhotoInput'))$('countPhotoInput').click();}
function onCountPhotoFile(file){if(!file)return;if($('st'))$('st').textContent='Preparing photo…';
  compressCountFile(file).then(function(photo){countPhoto=photo;if(!countPhotoId)countPhotoId=newCountId();renderCountPhoto();if($('st'))$('st').textContent='';if($('countPhotoInput'))$('countPhotoInput').value='';})
  .catch(function(){if($('st'))$('st').textContent='Could not read that photo. Take it again.';});}
function clearNoBarcode(){noBarcodeOn=false;
  if($('noBarcodeNote'))$('noBarcodeNote').hidden=true;if($('noBarcodeBox'))$('noBarcodeBox').hidden=true;
  if($('nameLabel'))$('nameLabel').textContent='Product name';if($('name'))$('name').placeholder='Product name';
  if($('commentLabel'))$('commentLabel').hidden=false;if($('comment'))$('comment').hidden=false;
  if($('p2'))$('p2').classList.remove('no-barcode');}
function startNoBarcode(){if(ocrOn)stopOcr();stopScanCamera();if(reader){try{reader.reset();}catch(e){}}
  lookupGen++;clearFields();clearNewItem();noBarcodeOn=true;code='NO BARCODE';scanT=performance.now();
  if($('p2')){$('p2').classList.add('count-locked');$('p2').classList.add('no-barcode');}
  if($('cam'))$('cam').classList.add('locked');
  if($('code'))$('code').innerHTML='<span class="pill no-barcode-pill">NO BARCODE</span>';
  if($('upc'))$('upc').textContent='';
  if($('manualBtn'))$('manualBtn').hidden=true;if($('noBarcodeBtn'))$('noBarcodeBtn').hidden=true;
  if($('manualBox'))$('manualBox').style.display='none';
  if($('noBarcodeNote'))$('noBarcodeNote').hidden=false;if($('noBarcodeBox'))$('noBarcodeBox').hidden=false;
  if($('nameLabel'))$('nameLabel').textContent='Product name (optional)';if($('name'))$('name').placeholder='Name if you know it';
  if($('ocrBtn'))$('ocrBtn').hidden=false;if($('optionalPhotoBtn'))$('optionalPhotoBtn').hidden=true;
  if($('commentLabel'))$('commentLabel').hidden=true;if($('comment')){$('comment').hidden=true;$('comment').value='NO BARCODE';}
  if($('st'))$('st').textContent='';if($('name'))$('name').focus();}
function clearNewItem(){newItemOn=false;if($('newItemNote'))$('newItemNote').hidden=true;
  if($('optionalPhotoBtn')&&!noBarcodeOn)$('optionalPhotoBtn').hidden=true;
  if($('optionalThumbs')&&!noBarcodeOn)$('optionalThumbs').innerHTML='';}
function markNewItem(){if(noBarcodeOn)return;newItemOn=true;
  if($('newItemNote'))$('newItemNote').hidden=false;
  if($('optionalPhotoBtn'))$('optionalPhotoBtn').hidden=false;
  if($('comment')&&!String($('comment').value||'').trim())$('comment').value='NEW ITEM';}
function hasQty(v){return String(v==null?'':v).trim()!=='';}
function qtyNumber(v){if(!hasQty(v))return null;const n=Number(String(v).trim());return isFinite(n)&&Math.floor(n)===n&&n>=0?n:null;}
function isLastScanPayload(data){return !!(data&&data.ok&&(data.lastScan===true||data.current===true));}
function formatScanWhen(stamp){const text=String(stamp==null?'':stamp).trim();if(!text)return '';
  const m=text.match(/^(\d{1,2})\/(\d{1,2})\/\d{4}\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])$/);
  if(!m)return text;return m[1]+'/'+m[2]+' '+String(Number(m[3]))+':'+m[4]+' '+m[5].toUpperCase();}
function currentCountRow(data){if(!data)return null;if(data.last)return data.last;if(data.found)return data;return null;}
function formatLastCount(data){const last=currentCountRow(data)||{};const who=String(last.cashier||data&&data.cashier||'').trim()||'someone';
  const when=formatScanWhen(last.timestamp||(data&&data.timestamp));
  return 'Last count: '+who+(when?', '+when:'');}
function showLookupNote(text){const note=$('lookupNote');if(!note)return;note.hidden=!text;note.textContent=text||'';}
function resetCurrentUi(){const line=$('lastCount');if(line){line.hidden=true;line.textContent='';}showLookupNote('');}
function fillQtyIfEmpty(id,value){const el=$(id);if(!el||hasQty(el.value)||value==null||value==='')return;el.value=String(value);}
function applyCurrentCount(data){const last=currentCountRow(data);if(!last)return;
  fillQtyIfEmpty('shelf',last.shelf!=null?last.shelf:data.shelf);
  fillQtyIfEmpty('stock',last.stock!=null?last.stock:data.stock);
  fillQtyIfEmpty('order',last.order!=null?last.order:data.order);
  if($('name')&&!hasQty($('name').value)&&last.product){$('name').value=last.product;nameEdited=true;}
  const line=$('lastCount');if(line){line.hidden=false;line.textContent=formatLastCount(data);}showLookupNote('');}
function countJsonp(url){return new Promise(function(resolve,reject){
  const cb='countScanCb'+Date.now()+Math.floor(Math.random()*1000);let done=false;
  const timer=setTimeout(function(){cleanup();reject(new Error('timeout'));},10000);
  function cleanup(){if(done)return;done=true;clearTimeout(timer);try{delete window[cb];}catch(e){window[cb]=undefined;}
    if(script.parentNode)script.parentNode.removeChild(script);}
  window[cb]=function(data){cleanup();resolve(data);};
  const script=document.createElement('script');
  script.src=url+(url.indexOf('?')>=0?'&':'?')+'callback='+cb;
  script.onerror=function(){cleanup();reject(new Error('jsonp'));};
  (document.head||document.body||document.documentElement).appendChild(script);});}
function lookupPreviousScan(){resetCurrentUi();
  const scanned=code,store=STORE_LABEL,gen=++lookupGen;if(!scanned||!store||noBarcodeOn)return;
  showLookupNote('Checking the last count…');
  countJsonp(SHEET_URL+'?action=lastScan&store='+encodeURIComponent(store)+'&code='+encodeURIComponent(scanned))
  .then(function(data){if(gen!==lookupGen||code!==scanned)return;
    if(!isLastScanPayload(data)){showLookupNote('');return;}
    if(data.found)applyCurrentCount(data);else showLookupNote('');})
  .catch(function(){if(gen!==lookupGen||code!==scanned)return;
    showLookupNote('Could not check the last count. You can still save this item.');});}
var productIndex=null,nameEdited=false,micRec=null,micOn=false;
function clearFoundName(){nameEdited=false;if($('foundName')){$('foundName').hidden=true;$('foundName').textContent='';}if($('retailPrice')){$('retailPrice').hidden=true;$('retailPrice').textContent='';}if($('name'))$('name').classList.remove('found');clearNewItem();}
function showFoundName(name){if($('foundName')){$('foundName').hidden=!name;$('foundName').textContent=name?'Found in Modisoft: '+name:'';}if($('name')&&name)$('name').classList.add('found');}
function showRetailPrice(item){var el=$('retailPrice');if(!el)return;
  if(!item||!window.ProductCatalog){el.hidden=true;el.textContent='';return;}
  var price=ProductCatalog.storePrice(item,STORE_LABEL);
  el.hidden=false;
  el.textContent=price==null?'No price at this store':'Retail: '+ProductCatalog.formatPrice(price);}
function fillProductName(info){var scanned=code;nameEdited=false;
  function apply(index){if(code!==scanned)return;var item=window.ProductCatalog?ProductCatalog.lookupItemInfo(index,info):null;var name=item?item.name:'';
    if(name){if($('name')&&!nameEdited)$('name').value=name;showFoundName(name);showRetailPrice(item);if($('ocrBtn'))$('ocrBtn').hidden=true;clearNewItem();}
    else{if($('name')&&!nameEdited)$('name').value='';clearFoundName();if($('ocrBtn'))$('ocrBtn').hidden=false;if(index)markNewItem();if($('name'))$('name').focus();}}
  // Names come from products.json only. A later last-count lookup may fill a
  // blank name from the Google Sheet. Unknown codes stay blank for the cashier.
  if(productIndex){apply(productIndex);return;}
  if(!window.ProductCatalog){apply(null);return;}
  ProductCatalog.loadCatalog().then(function(index){productIndex=index;apply(index);}).catch(function(){apply(null);});}
function speechEngine(){return window.SpeechRecognition||window.webkitSpeechRecognition||null;}
function setupMic(){var btn=$('micBtn'),note=$('micNote');if(!btn)return;
  if(speechEngine()){btn.hidden=false;if(note){note.hidden=true;note.textContent='';}}
  else{btn.hidden=true;if(note){note.hidden=false;note.textContent='Speech typing is not available in this browser.';}}}
function stopMic(){micOn=false;if(micRec){try{micRec.onresult=null;micRec.onerror=null;micRec.onend=null;micRec.stop();}catch(e){}micRec=null;}if($('micBtn'))$('micBtn').classList.remove('on');}
function toggleMic(){var SR=speechEngine();if(!SR){setupMic();return;}
  if(micOn){stopMic();return;}
  try{micRec=new SR();}catch(e){if($('micNote')){$('micNote').hidden=false;$('micNote').textContent='Speech typing is not available in this browser.';}return;}
  micOn=true;if($('micBtn'))$('micBtn').classList.add('on');
  micRec.lang='en-US';micRec.interimResults=false;micRec.maxAlternatives=1;
  micRec.onresult=function(ev){var text='';try{text=String(ev.results[0][0].transcript||'').trim();}catch(e){}
    if(text&&$('name')){$('name').value=text;nameEdited=true;ocrUserEdit=true;}};
  micRec.onerror=function(){stopMic();if($('micNote')){$('micNote').hidden=false;$('micNote').textContent='Could not hear that. Tap the mic and try again.';}};
  micRec.onend=function(){stopMic();};
  try{micRec.start();}catch(e){stopMic();}}
function storeFromQuery(){var search='';
  try{search=String((window.location&&window.location.search)||'');}catch(e){search='';}
  var m=search.match(/[?&]store=([^&]*)/i);if(!m)return '';
  try{return decodeURIComponent(m[1].replace(/\+/g,' '));}catch(e){return m[1];}}
function save(){if(noBarcodeOn){if(!countPhoto){$('st').textContent='Take one photo of the product';return;}}
  else if(!code){$('st').textContent='⚠️ Scan a barcode first';return;}
  if(!noBarcodeOn&&!$('name').value.trim()){$('st').textContent='⚠️ Type the product name';$('name').focus();return;}
  const shelfRaw=$('shelf').value,stockRaw=$('stock').value,orderRaw=$('order')?$('order').value:'';
  if(!hasQty(shelfRaw)&&!hasQty(stockRaw)&&!hasQty(orderRaw)){$('st').textContent='Enter shelf, stock, or order quantity before saving';$('shelf').focus();return;}
  if((hasQty(shelfRaw)&&qtyNumber(shelfRaw)==null)||(hasQty(stockRaw)&&qtyNumber(stockRaw)==null)||(hasQty(orderRaw)&&qtyNumber(orderRaw)==null)){$('st').textContent='⚠️ Use a whole number, 0 or more';$('shelf').focus();return;}
  if(!STORE_LABEL){$('st').textContent='⚠️ Pick a store first';return;}
  var comment=$('comment')&&!$('comment').hidden?$('comment').value:'';
  if(noBarcodeOn)comment=comment&&comment.indexOf('NO BARCODE')>=0?comment:'NO BARCODE';
  else if(newItemOn&&String(comment).indexOf('NEW ITEM')<0)comment=comment?('NEW ITEM. '+comment):'NEW ITEM';
  const it={code:noBarcodeOn?'NO BARCODE':code,name:$('name').value.trim(),shelf:hasQty(shelfRaw)?qtyNumber(shelfRaw):'',stock:hasQty(stockRaw)?qtyNumber(stockRaw):'',order:hasQty(orderRaw)?qtyNumber(orderRaw):'',comment:comment,store:STORE_LABEL,cashier:cashierName()};
  if(noBarcodeOn){it.noBarcode=true;it.flag='NO BARCODE';it.id=countPhotoId||newCountId();it.photo=countPhoto.data;it.kind='count';}
  else if(newItemOn){it.flag='NEW ITEM';if(countPhoto){it.photo=countPhoto.data;it.id=countPhotoId||newCountId();it.kind='count';}}
  $('st').textContent='Saving...';const t0=performance.now(),s0=scanT;
  var savedLabel=noBarcodeOn?(it.name||'NO BARCODE'):it.code;
  function finishSave(){const t1=performance.now(),req=Math.round(t1-t0),tot=Math.round(t1-s0);
    $('st').textContent='✅ Saved '+savedLabel+' in '+req+' ms (scan to saved: '+(tot/1000).toFixed(1)+' s)';console.log('Sheet save',{requestMs:req,scanToSavedMs:tot});}
  if(it.photo||it.noBarcode){
    fetch(SHEET_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(it)})
    .then(function(res){return res.text().then(function(text){try{return JSON.parse(text);}catch(e){return {ok:true};}});})
    .catch(function(){return fetch(SHEET_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(it)}).then(function(){return {ok:true,opaque:true};});})
    .then(function(result){if(result&&result.ok===false){$('st').textContent='❌ Save failed. Check internet and try again.';return;}
      finishSave();if(ocrOn)stopOcr();lookupGen++;clearFields();scan();})
    .catch(function(){$('st').textContent='❌ Save failed. Check internet and try again.';});
    return;}
  fetch(SHEET_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain'},body:JSON.stringify(it)})
  .then(()=>{finishSave();})
  .catch(()=>{$('st').textContent='❌ Save failed. Check internet and try again.';});
  if(ocrOn)stopOcr();lookupGen++;clearFields();scan();}
var CASHIER_KEY='barcodeScannerCashier';
function cashierName(){var el=$('cashier');return el&&el.value?String(el.value).trim():'';}
function rememberCashier(){try{localStorage.setItem(CASHIER_KEY,cashierName());}catch(e){}}
function loadCashier(){var el=$('cashier');if(!el)return;try{var saved=localStorage.getItem(CASHIER_KEY);if(saved)el.value=saved;}catch(e){}}
function normalizeCountStore(value){var text=String(value==null?'':value).trim().toLowerCase();
  if(text==='outrun'||text==='thomasville outrun')return 'Outrun';
  if(text==='chevron'||text==='thomasville chevron')return 'Chevron';
  return '';}
function applyCountStore(label){var store=COUNT_STORES[normalizeCountStore(label)]||null;
  STORE_LABEL=store?store.label:'';STORE_NAME=store?store.name:'';
  if(document.body&&document.body.setAttribute){
    if(store){document.body.setAttribute('data-label',store.label);document.body.setAttribute('data-name',store.name);}
    else{document.body.removeAttribute&&document.body.removeAttribute('data-label');document.body.removeAttribute&&document.body.removeAttribute('data-name');}}
  document.title=store?store.name:'Varsa Group Inventory Count';
  var buttons=document.querySelectorAll?document.querySelectorAll('.count-store'):[];
  for(var i=0;i<buttons.length;i++){var on=store&&buttons[i].getAttribute('data-store')===store.label;
    buttons[i].classList.toggle('on',!!on);buttons[i].setAttribute('aria-pressed',on?'true':'false');}
  var banner=$('storeBanner');
  if(banner){banner.hidden=!store;banner.className='store-banner'+(store?' '+store.label.toLowerCase():'');}
  if($('storeBannerText'))$('storeBannerText').textContent=store?store.banner:'';
  if($('p2'))$('p2').classList.toggle('count-locked',!!code);
  if($('photoLink'))$('photoLink').href=store?'item-photo.html?store='+store.label:'item-photo.html';
  if($('p1st')&&store)$('p1st').textContent='';}
function pickCountStore(label){applyCountStore(label);}
function changeStore(){if(ocrOn)stopOcr();stopScanCamera();if(reader){try{reader.reset();}catch(e){}}
  code='';lookupGen++;clearFields();$('p2').classList.remove('on');$('p1').classList.add('on');if(window.scrollTo)window.scrollTo(0,0);}
function bindCountStores(){var buttons=document.querySelectorAll?document.querySelectorAll('.count-store'):[];
  for(var i=0;i<buttons.length;i++){(function(btn){btn.addEventListener('click',function(){pickCountStore(btn.getAttribute('data-store'));});})(buttons[i]);}}
loadCashier();
bindCountStores();
setupMic();
if(storeFromQuery())pickCountStore(storeFromQuery());
if(window.ProductCatalog)ProductCatalog.loadCatalog().then(function(index){productIndex=index;}).catch(function(){catalogFailed=true;});
$('cashier').addEventListener('input',rememberCashier);
$('cashier').addEventListener('change',rememberCashier);
$('name').addEventListener('keydown',e=>{if(e.key==='Enter')save();});
$('manualUpc').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();useManual();}});
$('name').addEventListener('input',()=>{nameEdited=true;if(ocrOn)ocrUserEdit=true;});
if($('countPhotoInput'))$('countPhotoInput').addEventListener('change',function(){onCountPhotoFile(this.files&&this.files[0]);});
