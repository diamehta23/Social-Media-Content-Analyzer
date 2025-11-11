import React, { useState, useRef } from 'react';


pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;


const stopwords = new Set(["the","is","in","and","to","a","of","for","on","with","that","this","it","as","are","be","at","by","an"]);


export default function App(){
const [files, setFiles] = useState([]);
const [processing, setProcessing] = useState(false);
const [error, setError] = useState('');
const [extracted, setExtracted] = useState('');
const [suggestions, setSuggestions] = useState([]);
const inputRef = useRef();


function handleFiles(selected){
setError('');
setExtracted('');
setSuggestions([]);
setFiles(Array.from(selected));
}


async function extractTextFromPDF(file){
const arrayBuffer = await file.arrayBuffer();
const pdf = await pdfjsLib.getDocument({data: arrayBuffer}).promise;
let fullText='';
for(let p=1;p<=pdf.numPages;p++){
const page = await pdf.getPage(p);
const content = await page.getTextContent();
const strings = content.items.map(i => i.str);
fullText += strings.join(' ') + '\n\n';
}
return fullText;
}


async function extractTextFromImage(file){
const { data: { text } } = await Tesseract.recognize(file, 'eng', { logger: m => {/* optional progress */} });
return text;
}


function analyzeText(text){
const words = text.toLowerCase().replace(/[^a-z0-9\s]/g,' ').split(/\s+/).filter(Boolean);
const freq = {};
words.forEach(w=>{ if(!stopwords.has(w) && w.length>2){ freq[w]=(freq[w]||0)+1 } });
const sorted = Object.entries(freq).sort((a,b)=>b[1]-a[1]);
const top = sorted.slice(0,8).map(x=>x[0]);


// simple sentiment heuristic
const positive = ['great','good','happy','love','excellent','best','awesome','amazing','win','success'];
const negative = ['bad','sad','angry','problem','issue','worse','hate','fail'];
const posCount = words.filter(w=>positive.includes(w)).length;
const negCount = words.filter(w=>negative.includes(w)).length;
const sentiment = posCount>=negCount ? (posCount===negCount? 'neutral' : 'positive') : 'negative';


const recs = [];
if(words.length < 10) recs.push('Post is short — add more context and a clear CTA (call-to-action).');
if(top.length) recs.push('Consider using hashtags and keywords: ' + top.map(t=>`#${t}`).join(' '));
if(sentiment==='negative') recs.push('Tone seems negative — soften language to improve engagement.');
if(sentiment==='positive') recs.push('Tone is positive — add a direct CTA (e.g., "Share your thoughts") to increase engagement.');
if(words.length>280) recs.push('Post is long — try shortening the message or breaking into multiple posts for higher readability.');


return { keywords: top, sentiment, recommendations: recs };
}
return (
<div className="container">
<div className="header">
<h2>Social Media Content Analyzer</h2>
</div>


<div
className="dropzone"
onDragOver={(e)=>e.preventDefault()}
onDrop={onDrop}
onClick={() => inputRef.current.click()}
>
<input ref={inputRef} type="file" style={{display:'none'}} multiple onChange={(e)=>handleFiles(e.target.files)} />
<div><strong>Drag & drop</strong> PDF or images here — or click to pick files</div>
<div style={{fontSize:'12px', marginTop:8}}>Supports PDFs, PNG, JPG, TIFF. Text extraction runs in your browser.</div>
</div>


<div className="file-list">
{files.length>0 && <div><strong>Selected files:</strong> {files.map(f=>f.name).join(', ')}</div>}
</div>


<div style={{marginTop:12}}>
<button onClick={handleProcess} disabled={processing}>{processing? 'Processing...' : 'Extract & Analyze'}</button>
</div>


{processing && <div className="loading">Working — this can take up to a minute for images</div>}
{error && <div className="error">{error}</div>}


{extracted && (
<div>
<h3>Extracted Text</h3>
<div className="preview">{extracted}</div>
</div>
)}




<div style={{marginTop:18,fontSize:12,color:'#6b7280'}}>Notes: Extraction happens in-browser. For better OCR accuracy use high-resolution images. To add advanced sentiment or summarization, connect a free-tier AI API and send the extracted text to it.</div>
</div>
);
}