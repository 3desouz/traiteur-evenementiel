import React, { useState } from "react";
import { T } from "../theme.js";
import { useMobile } from "../utils.jsx";

export default function LandingPage({onEnter,onLogin,showLoginForm,onLoginSubmit,onCloseLogin}) {
  const isMobile = useMobile();
  const [form, setForm] = useState({nom:"",tel:"",email:"",message:""});
  const [sent, setSent] = useState(false);
  const [le,setLe]=useState(""); const [lp,setLp]=useState(""); const [lerr,setLerr]=useState(""); const [ll,setLl]=useState(false);
  const loginSubmit = async e => {
    e.preventDefault(); setLl(true); setLerr("");
    try { await onLoginSubmit(le,lp); } catch { setLerr("Identifiants incorrects."); }
    setLl(false);
  };
  const sendContact = e => {
    e.preventDefault();
    window.open("mailto:contact@traiteur.fr?subject=Demande - "+form.nom+"&body="+encodeURIComponent("Nom: "+form.nom+"\nTel: "+form.tel+"\nEmail: "+form.email+"\n\n"+form.message));
    setSent(true); setTimeout(()=>setSent(false),3000);
  };
  const COLOR="#C8960A";
  const inp = {width:"100%",padding:"10px 13px",fontSize:13,fontFamily:"Syne,sans-serif",border:"1px solid rgba(255,255,255,.15)",borderRadius:8,background:"rgba(255,255,255,.07)",color:"#fff",outline:"none",boxSizing:"border-box"};
  const SERVICES = [
    {icon:"💍",label:"Mariage",desc:"Menu gastronomique, vin d'honneur, service cle en main."},
    {icon:"🏢",label:"Evenement entreprise",desc:"Seminaires, cocktails, buffets 50 a 500 personnes."},
    {icon:"🥂",label:"Cocktail",desc:"Canapes maison, verrines, personnel de service."},
    {icon:"📦",label:"Livraison plateau",desc:"Plateaux equilibres livres en entreprise."},
  ];
  return (
    <div style={{minHeight:"100vh",background:"#080600",fontFamily:"Syne,sans-serif",color:"#fff",overflowX:"hidden"}}>
      {showLoginForm && (
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.85)",zIndex:900,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
          <div style={{background:"#100D00",border:"1px solid "+COLOR+"66",borderRadius:16,padding:36,width:"100%",maxWidth:380}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24}}>
              <div>
                <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:20,fontWeight:400}}>Espace equipe</h2>
                <p style={{fontSize:11,color:"rgba(255,255,255,.35)",marginTop:3}}>Traiteur Evenements</p>
              </div>
              <button onClick={onCloseLogin} style={{background:"rgba(255,255,255,.08)",border:"none",borderRadius:8,width:32,height:32,cursor:"pointer",color:"rgba(255,255,255,.5)",fontSize:16}}>✕</button>
            </div>
            <form onSubmit={loginSubmit} style={{display:"flex",flexDirection:"column",gap:12}}>
              <input style={inp} type="email" placeholder="Email" value={le} onChange={e=>setLe(e.target.value)} required/>
              <input style={inp} type="password" placeholder="Mot de passe" value={lp} onChange={e=>setLp(e.target.value)} required/>
              {lerr && <p style={{fontSize:12,color:"#E07070",textAlign:"center"}}>{lerr}</p>}
              <button type="submit" disabled={ll} style={{width:"100%",padding:"12px",background:ll?COLOR+"66":COLOR,color:"#fff",border:"none",borderRadius:8,cursor:ll?"not-allowed":"pointer",fontFamily:"Syne,sans-serif",fontWeight:700,fontSize:14}}>
                {ll?"Connexion...":"Se connecter →"}
              </button>
            </form>
          </div>
        </div>
      )}

      <div style={{position:"relative",padding:isMobile?"80px 24px 60px":"110px 60px 80px",minHeight:isMobile?"auto":"80vh",display:"flex",flexDirection:"column",justifyContent:"center",overflow:"hidden"}}>
        <div style={{position:"absolute",inset:0,background:"linear-gradient(135deg,#080600 0%,#100D00 60%,#080600 100%)"}}/>
        <div style={{position:"absolute",left:0,top:"20%",width:4,height:"60%",background:"linear-gradient(to bottom,transparent,"+COLOR+",transparent)"}}/>
        <div style={{position:"relative",zIndex:1,maxWidth:1100,margin:"0 auto",width:"100%"}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:COLOR+"22",border:"1px solid "+COLOR+"55",borderRadius:100,padding:"5px 16px",marginBottom:28}}>
            <div style={{width:7,height:7,borderRadius:"50%",background:COLOR}}/>
            <span style={{fontSize:11,fontWeight:700,letterSpacing:".12em",textTransform:"uppercase",color:COLOR}}>Toulouse & Occitanie — Depuis 2013</span>
          </div>
          <h1 className="lp-hero-title" style={{fontFamily:"'Playfair Display',serif",fontSize:isMobile?42:68,fontWeight:400,lineHeight:1.1,marginBottom:22}}>
            Traiteur<br/>
            <span style={{color:COLOR,fontStyle:"italic"}}>Evenements</span>
          </h1>
          <p style={{fontSize:isMobile?15:17,color:"rgba(255,255,255,.5)",maxWidth:520,lineHeight:1.7,marginBottom:36}}>
            Devis gratuit. Intervention rapide. Equipe professionnelle.
          </p>
          <div className="lp-cta" style={{display:"flex",gap:14,flexWrap:"wrap"}}>
            <button onClick={onEnter} style={{background:COLOR,color:"#fff",border:"none",borderRadius:10,padding:"13px 26px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:14,fontWeight:700,boxShadow:"0 4px 20px "+COLOR+"55"}}>
              Acceder a la plateforme
            </button>
            <button onClick={()=>document.getElementById("lp-contact")?.scrollIntoView({behavior:"smooth"})} style={{background:"rgba(255,255,255,.07)",color:"rgba(255,255,255,.8)",border:"1px solid rgba(255,255,255,.15)",borderRadius:10,padding:"13px 26px",cursor:"pointer",fontFamily:"Syne,sans-serif",fontSize:14}}>
              Demander un devis →
            </button>
          </div>
        </div>
      </div>

      <div className="lp-section" style={{padding:isMobile?"48px 24px":"72px 60px",background:"#100D00"}}>
        <div style={{maxWidth:1100,margin:"0 auto"}}>
          <p style={{fontSize:11,fontWeight:700,letterSpacing:".14em",textTransform:"uppercase",color:COLOR,marginBottom:10}}>Nos prestations</p>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:isMobile?26:38,fontWeight:400,marginBottom:44}}>Ce que nous faisons</h2>
          <div className="lp-grid" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"repeat(2,1fr)",gap:18}}>
            {SERVICES.map(function(s) { return (
              <div key={s.label} style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.07)",borderRadius:14,padding:26,borderLeft:"3px solid "+COLOR}}>
                <div style={{fontSize:28,marginBottom:14}}>{""+s.icon}</div>
                <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:18,fontWeight:400,marginBottom:10}}>{""+s.label}</h3>
                <p style={{fontSize:13,color:"rgba(255,255,255,.42)",lineHeight:1.65}}>{""+s.desc}</p>
              </div>
            ); }  )}
          </div>
        </div>
      </div>

      <div id="lp-contact" className="lp-section" style={{padding:isMobile?"48px 24px":"72px 60px",background:"#080600"}}>
        <div style={{maxWidth:1100,margin:"0 auto"}}>
          <div className="lp-contact-grid" style={{display:"grid",gridTemplateColumns:isMobile?"1fr":"1fr 1fr",gap:56,alignItems:"start"}}>
            <div>
              <p style={{fontSize:11,fontWeight:700,letterSpacing:".14em",textTransform:"uppercase",color:COLOR,marginBottom:10}}>Contact</p>
              <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:isMobile?26:34,fontWeight:400,marginBottom:24}}>Devis gratuit et rapide</h2>
              <div style={{display:"flex",flexDirection:"column",gap:13}}>
                {"📞,05 XX XX XX XX,Disponible en journee|✉️,contact@traiteur.fr,Reponse sous 24h|📍,Toulouse, Colomiers, Muret,Zone d'intervention".split("|").map(function(item) {
                  var parts=item.split(","); var ic=parts[0],txt=parts[1],sub=parts[2];
                  return (<div key={txt} style={{display:"flex",alignItems:"center",gap:14,padding:"12px 16px",background:"rgba(255,255,255,.04)",borderRadius:10,border:"1px solid rgba(255,255,255,.07)"}}>
                    <span style={{fontSize:18}}>{""+ic}</span>
                    <div><div style={{fontSize:13,fontWeight:600}}>{""+txt}</div><div style={{fontSize:11,color:"rgba(255,255,255,.3)",marginTop:2}}>{""+sub}</div></div>
                  </div>);
                })}
              </div>
            </div>
            <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.08)",borderRadius:16,padding:30}}>
              <h3 style={{fontFamily:"'Playfair Display',serif",fontSize:19,fontWeight:400,marginBottom:20}}>Demande de devis</h3>
              <form onSubmit={sendContact} style={{display:"flex",flexDirection:"column",gap:11}}>
                <input style={inp} placeholder="Nom / Prenom" value={form.nom} onChange={e=>setForm(f=>({...f,nom:e.target.value}))} required/>
                <input style={inp} placeholder="Telephone" value={form.tel} onChange={e=>setForm(f=>({...f,tel:e.target.value}))}/>
                <input style={inp} type="email" placeholder="Email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} required/>
                <textarea style={{...inp,height:100,resize:"vertical"}} placeholder="Decrivez votre besoin..." value={form.message} onChange={e=>setForm(f=>({...f,message:e.target.value}))} required/>
                <button type="submit" style={{width:"100%",padding:"13px",background:COLOR,color:"#fff",border:"none",borderRadius:8,cursor:"pointer",fontFamily:"Syne,sans-serif",fontWeight:700,fontSize:14}}>
                  {sent?"✓ Envoye !":"Envoyer →"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div style={{padding:"24px 60px",background:"#100D00",borderTop:"1px solid rgba(255,255,255,.05)",display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
        <span style={{fontFamily:"'Playfair Display',serif",fontSize:16,color:COLOR}}>Traiteur <span style={{fontSize:10,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"rgba(255,255,255,.2)"}}>Evenements</span></span>
        <span style={{fontSize:11,color:"rgba(255,255,255,.18)"}}>&copy; {new Date().getFullYear()} — Toulouse & Occitanie</span>
        <button onClick={onLogin} style={{background:COLOR+"22",border:"1px solid "+COLOR+"44",borderRadius:8,padding:"7px 16px",cursor:"pointer",color:COLOR,fontFamily:"Syne,sans-serif",fontSize:12,fontWeight:600}}>Connexion equipe</button>
      </div>
    </div>
  );
}
