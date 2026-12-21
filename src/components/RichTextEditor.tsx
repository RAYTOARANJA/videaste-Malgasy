"use client";
import {useEffect,useRef} from "react";
import "./RichTextEditor.css";
import {safeRichHtml} from "@/components/RichText";

export type RichTextFont={id?:string;name?:string;family:string};
type Props={label?:string;value:string;onChange:(value:string)=>void;fonts?:RichTextFont[];placeholder?:string;minHeight?:number;maxLength?:number};

export default function RichTextEditor({label,value,onChange,fonts=[],placeholder="Écris ton texte…",minHeight=44,maxLength}:Props){
 const editor=useRef<HTMLDivElement>(null);
 const savedRange=useRef<Range|null>(null);

 useEffect(()=>{
  const el=editor.current;
  if(el&&document.activeElement!==el){
   const next=value||"";
   if(el.innerHTML!==next){
    if(/<\/?(?:span|strong|b|em|i|u|br|p)\b/i.test(next))el.innerHTML=safeRichHtml(next);
    else el.textContent=next;
   }
  }
 },[value]);

 function remember(){
  const selection=window.getSelection();
  const el=editor.current;
  if(!selection||!el||!selection.rangeCount)return;
  const range=selection.getRangeAt(0);
  if(el.contains(range.commonAncestorContainer))savedRange.current=range.cloneRange();
 }
 function restore(){
  const selection=window.getSelection();
  const el=editor.current;
  const range=savedRange.current;
  if(!selection||!el||!range)return false;
  // Toolbar clicks and React updates can invalidate a previously saved DOM Range.
  if(!range.startContainer.isConnected||!range.endContainer.isConnected||
     !el.contains(range.startContainer)||!el.contains(range.endContainer)){
   savedRange.current=null;
   return false;
  }
  try{
   selection.removeAllRanges();
   selection.addRange(range);
   return selection.rangeCount>0;
  }catch{
   savedRange.current=null;
   return false;
  }
 }
 function serialize(el:HTMLDivElement){
  return /<(?:span|strong|b|em|i|u)\b/i.test(el.innerHTML)?el.innerHTML:el.innerText;
 }
 function applyStyle(style:Partial<CSSStyleDeclaration>){
  const el=editor.current;
  if(!el)return;
  if(style.textAlign){
   const wrapper=document.createElement("span");
   wrapper.style.display="block";
   wrapper.style.textAlign=String(style.textAlign);
   wrapper.innerHTML=el.innerHTML;
   el.replaceChildren(wrapper);
   savedRange.current=null;
   onChange(serialize(el));
   el.focus();
   return;
  }
  el.focus();
  const restored=restore();
  if(!restored)remember();
  const selection=window.getSelection();
  if(!selection?.rangeCount||selection.isCollapsed)return;
  const range=selection.getRangeAt(0);
  const span=document.createElement("span");
  Object.assign(span.style,style);
  try{
   span.appendChild(range.extractContents());
   range.insertNode(span);
   const next=document.createRange();
   next.selectNodeContents(span);
   selection.removeAllRanges();
   selection.addRange(next);
   savedRange.current=next.cloneRange();
   onChange(serialize(el));
  }catch{
   savedRange.current=null;
   try{
    document.execCommand("styleWithCSS",false,"true");
    if(style.color)document.execCommand("foreColor",false,style.color);
   }catch{/* Unsupported browser editing command: leave the text unchanged. */}
   onChange(serialize(el));
  }
 }
 function command(name:string){
  const el=editor.current;
  if(!el)return;
  el.focus();
  restore();
  try{document.execCommand(name,false);}
  catch{/* Ignore unsupported contentEditable commands instead of crashing the admin. */}
  remember();
  onChange(serialize(el));
 }
 function paste(e:React.ClipboardEvent<HTMLDivElement>){
  e.preventDefault();
  const text=e.clipboardData.getData("text/plain");
  document.execCommand("insertText",false,text);
 }
 function changed(){
  if(!editor.current)return;
  if(maxLength&&editor.current.innerText.length>maxLength)editor.current.innerText=editor.current.innerText.slice(0,maxLength);
  onChange(serialize(editor.current));
 }

 return <div className="emp-rich-editor">
  <div className="emp-rich-layout">
   <div ref={editor} className="emp-rich-content" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" data-placeholder={placeholder} style={{minHeight}} onInput={changed} onKeyUp={remember} onMouseUp={remember} onPaste={paste} onBlur={changed}/>
   <aside className="emp-rich-toolbar" aria-label="Réglages du texte" onMouseDown={remember}>
    <span className="emp-rich-toolbar-title">Mise en forme</span>
    <div className="emp-rich-tool-row">
     <button type="button" title="Gras" aria-label="Gras" onClick={()=>command("bold")}><b>G</b></button>
     <button type="button" title="Italique" aria-label="Italique" onClick={()=>command("italic")}><i>I</i></button>
     <button type="button" title="Souligné" aria-label="Souligné" onClick={()=>command("underline")}><u>U</u></button>
    </div>
    <div className="emp-rich-tool-label">Police<select aria-label="Police du texte sélectionné" defaultValue="" onMouseDown={remember} onChange={e=>{if(e.target.value)applyStyle({fontFamily:e.target.value});e.target.value="";}}>
     <option value="">Choisir</option>{fonts.map((font,i)=><option key={font.id||font.family+i} value={font.family}>{font.name||font.family}</option>)}
    </select></div>
    <div className="emp-rich-tool-label">Taille<select aria-label="Taille du texte sélectionné" defaultValue="" onMouseDown={remember} onChange={e=>{if(e.target.value)applyStyle({fontSize:e.target.value});e.target.value="";}}>
     <option value="">Choisir</option>{["12px","14px","16px","18px","20px","24px","28px","32px","40px","48px"].map(size=><option key={size} value={size}>{size}</option>)}
    </select></div>
    <div className="emp-rich-tool-label">Position<select aria-label="Position du texte" defaultValue="left" onChange={e=>applyStyle({textAlign:e.target.value as CSSStyleDeclaration["textAlign"]})}>
     <option value="left">Gauche</option><option value="center">Centre</option><option value="right">Droite</option><option value="justify">Justifié</option>
    </select></div>
    <div className="emp-rich-tool-label">Couleur<label className="emp-rich-color"><span>Aa</span><input aria-label="Couleur du texte sélectionné" type="color" defaultValue="#ffffff" onMouseDown={remember} onChange={e=>applyStyle({color:e.target.value})}/></label></div>
    <div className="emp-rich-tool-label">Espacement<select aria-label="Espacement des lettres" defaultValue="" onMouseDown={remember} onChange={e=>{if(e.target.value!=="")applyStyle({letterSpacing:e.target.value});e.target.value="";}}>
     <option value="">Choisir</option>{["0px","0.5px","1px","1.5px","2px","3px"].map(size=><option key={size} value={size}>{size}</option>)}
    </select></div>
    <button type="button" className="emp-rich-reset" title="Retirer la mise en forme" onClick={()=>command("removeFormat")}>↺ Réinitialiser</button>
   </aside>
  </div>
  {label&&<small className="emp-rich-help">Sélectionne un mot ou une phrase pour modifier sa police, sa taille ou sa couleur. La position s’applique au texte du champ.</small>}
 </div>;
}
