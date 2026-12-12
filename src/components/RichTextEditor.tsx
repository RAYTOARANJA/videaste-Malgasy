"use client";
import {useEffect,useRef} from "react";
import "./RichTextEditor.css";
export type RichTextFont={id?:string;name?:string;family:string};
type Props={label?:string;value:string;onChange:(value:string)=>void;fonts?:RichTextFont[];placeholder?:string;minHeight?:number;maxLength?:number};
export default function RichTextEditor({label,value,onChange,fonts=[],placeholder="Écris ton texte…",minHeight=44,maxLength}:Props){
 const editor=useRef<HTMLDivElement>(null),savedRange=useRef<Range|null>(null);
 useEffect(()=>{const el=editor.current;if(el&&document.activeElement!==el){const next=value||"";if(el.innerHTML!==next)el.innerHTML=next;}},[value]);
 function remember(){const selection=window.getSelection();if(selection?.rangeCount&&editor.current?.contains(selection.anchorNode))savedRange.current=selection.getRangeAt(0).cloneRange();}
 function restore(){const selection=window.getSelection();if(!selection||!savedRange.current)return false;selection.removeAllRanges();selection.addRange(savedRange.current);return true;}
 function applyStyle(style:Partial<CSSStyleDeclaration>){const el=editor.current;if(!el)return;el.focus();if(!restore())remember();const selection=window.getSelection();if(!selection?.rangeCount||selection.isCollapsed)return;const range=selection.getRangeAt(0);const span=document.createElement("span");Object.assign(span.style,style);try{span.appendChild(range.extractContents());range.insertNode(span);const next=document.createRange();next.selectNodeContents(span);selection.removeAllRanges();selection.addRange(next);savedRange.current=next.cloneRange();onChange(el.innerHTML);}catch{document.execCommand("styleWithCSS",false,"true");if(style.color)document.execCommand("foreColor",false,style.color);onChange(el.innerHTML);}}
 function command(name:string){editor.current?.focus();restore();document.execCommand(name,false);remember();if(editor.current)onChange(editor.current.innerHTML);}
 function paste(e:React.ClipboardEvent<HTMLDivElement>){e.preventDefault();const text=e.clipboardData.getData("text/plain");document.execCommand("insertText",false,text);}
 function changed(){if(editor.current){let html=editor.current.innerHTML;if(maxLength&&editor.current.innerText.length>maxLength){editor.current.innerText=editor.current.innerText.slice(0,maxLength);html=editor.current.innerHTML;}onChange(html);}}
 return <div className="emp-rich-editor"><div className="emp-rich-toolbar" onMouseDown={remember}>
  <button type="button" title="Gras" onClick={()=>command("bold")}><b>G</b></button><button type="button" title="Italique" onClick={()=>command("italic")}><i>I</i></button><button type="button" title="Souligné" onClick={()=>command("underline")}><u>U</u></button>
  <label className="emp-rich-color" title="Couleur du texte">A<input aria-label="Couleur du texte sélectionné" type="color" defaultValue="#ffffff" onMouseDown={remember} onChange={e=>applyStyle({color:e.target.value})}/></label>
  <select aria-label="Police du texte sélectionné" defaultValue="" onMouseDown={remember} onChange={e=>{if(e.target.value)applyStyle({fontFamily:e.target.value});e.target.value="";}}><option value="">Police</option>{fonts.map((f,i)=><option key={f.id||f.family+i} value={f.family}>{f.name||f.family}</option>)}</select>
  <select aria-label="Taille du texte sélectionné" defaultValue="" onMouseDown={remember} onChange={e=>{if(e.target.value)applyStyle({fontSize:e.target.value});e.target.value="";}}><option value="">Taille</option>{["12px","14px","16px","18px","20px","24px","28px","32px","40px","48px"].map(s=><option key={s} value={s}>{s}</option>)}</select>
  <button type="button" title="Retirer la mise en forme" onClick={()=>{applyStyle({color:"",fontFamily:"",fontSize:"",fontWeight:"",fontStyle:"",textDecoration:""});}}>↺</button>
 </div><div ref={editor} className="emp-rich-content" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" data-placeholder={placeholder} style={{minHeight}} onInput={changed} onKeyUp={remember} onMouseUp={remember} onPaste={paste} onBlur={changed}/>{label&&<small className="emp-rich-help">Sélectionne un mot ou une phrase avant d’appliquer une mise en forme.</small>}</div>;
}