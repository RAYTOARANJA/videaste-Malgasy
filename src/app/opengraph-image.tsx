import {ImageResponse} from "next/og";
export const runtime="edge";
export const alt="Edit Market Pro — Premium creative digital assets";
export const size={width:1200,height:630};
export const contentType="image/png";
export default function OpenGraphImage(){return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",padding:"84px",background:"linear-gradient(135deg,#080808 0%,#191919 55%,#29220b 100%)",color:"#fff",fontFamily:"Arial"}}><div style={{fontSize:26,letterSpacing:8,color:"#f5cf28",fontWeight:700}}>EDIT MARKET PRO</div><div style={{fontSize:76,fontWeight:800,lineHeight:1.08,marginTop:34,maxWidth:950}}>Creative resources.<br/>Made for creators.</div><div style={{fontSize:28,color:"#c8c8c8",marginTop:30}}>LUTs · Presets · Templates · Transitions · Motion assets</div><div style={{position:"absolute",right:80,bottom:60,fontSize:22,color:"#f5cf28"}}>editmarketpro.com</div></div>,size)}
