import React, { useState, useEffect, useMemo, useRef } from "react";
import { T } from "../theme.js";
import { fmt, fmtDate, useMobile, useTablet } from "../utils.jsx";
import { Card, Stitle, KpiCard } from "../components/UI.jsx";

function PageIA({projets, factures, commandes3d, clients}) {
  const isMobile = useMobile();
  const isTablet = useTablet();
  const [mode, setMode]         = useState("devis");
  const [input, setInput]       = useState("");
  const [result, setResult]     = useState("");
  const [loading, setLoading]   = useState(false);
  const [history, setHistory]   = useState([]);

  const MODES = [
    {id:"devis",    icon:"📋", label:"Scoring devis",        desc:"Analysez un projet et obtenez les lignes de devis suggérées avec tarifs"},
    {id:"ao",       icon:"🎯", label:"Analyse AO",           desc:"Collez un appel d'offres et obtenez un score + résumé + points d'attention"},
    {id:"redaction",icon:"✍️", label:"Rédaction réponse AO", desc:"Générez un squelette de réponse à un appel d'offres"},
    {id:"tarif",    icon:"💰", label:"Suggestion de tarif",  desc:"Décrivez un projet et obtenez une estimation tarifaire basée sur votre grille"},
    {id:"desc",     icon:"📝", label:"Description projet",   desc:"Quelques mots-clés → description complète pour votre portfolio ou devis"},
    {id:"analyse",  icon:"📊", label:"Analyse activité",     desc:"Posez une question sur vos données : CA, projets, tendances"},
  ];

  const PROMPTS = {
    devis: (inp, ctx) => `Tu es un assistant pour une entreprise française (Empire Pilotage) spécialisée en infographie 3D, BTP et impression 3D. 
Grille tarifaire : Plans Solidworks 85€/h, Rendu 3DS Max 95€/h, Animation Unreal 120€/h, Signalétique 75€/h, Identité visuelle 800€ forfait, Pose columbarium 380€/case, Installation panneau 150€/panneau, Terrassement 65€/h, Impression résine 45€/cm³, Impression PLA 0.08€/gramme, Figurine 180€ pièce.
Projets récents pour contexte : ${ctx.projets}.
Analyse ce projet et génère un devis structuré avec des lignes détaillées (désignation, quantité, unité, prix unitaire). Format : liste numérotée des lignes puis total estimé HT. Sois précis et professionnel.
Projet à devisser : ${inp}`,

    ao: (inp) => `Tu es un expert en marchés publics pour une PME française (Empire Pilotage — infographie 3D, BTP, impression 3D).
Analyse cet appel d'offres et donne :
1. SCORE DE PERTINENCE (0-10) avec justification en 2 lignes
2. RÉSUMÉ en 3 points clés
3. POINTS D'ATTENTION (risques, exigences spéciales)
4. COMPÉTENCES REQUISES vs nos capacités
5. RECOMMANDATION finale : Candidater / Passer / À étudier

Appel d'offres : ${inp}`,

    redaction: (inp) => `Tu es un rédacteur spécialisé en réponses aux appels d'offres pour Empire Pilotage (infographie 3D, BTP, impression 3D, Grand Est France).
Rédige un squelette de réponse professionnelle à cet appel d'offres. Structure : Présentation société, Compréhension du besoin, Méthodologie proposée, Références similaires, Équipe mobilisée, Planning indicatif.
Sois concis, professionnel, et adapte le contenu à notre activité.
Appel d'offres : ${inp}`,

    tarif: (inp, ctx) => `Tu es un consultant pricing pour Empire Pilotage (infographie 3D, BTP, impression 3D).
Grille tarifaire : Plans Solidworks 85€/h, Rendu 3DS Max 95€/h, Animation Unreal 120€/h, Signalétique 75€/h, Pose columbarium 380€/case, Impression résine 45€/cm³.
Projets similaires récents : ${ctx.projets}.
Estime le tarif pour ce projet en détaillant le raisonnement : heures estimées par tâche, tarif applicable, total HT.
Projet : ${inp}`,

    desc: (inp) => `Tu es un rédacteur créatif pour Empire Pilotage, studio d'infographie 3D et BTP dans le Grand Est.
À partir de ces mots-clés, rédige une description de projet élégante et professionnelle (3-5 phrases max) adaptée pour un portfolio ou un devis. Ton sobre, professionnel, valorisant.
Mots-clés : ${inp}`,

    analyse: (inp, ctx) => `Tu es un analyste business pour Empire Pilotage.
Données disponibles :
- Projets actifs : ${ctx.nbProjets} (CA total : ${ctx.caTotal}€)
- Factures ce mois : ${ctx.nbFacts} (${ctx.caMois}€ facturé)
- Commandes 3D : ${ctx.nbCmd3d} 
- Clients actifs : ${ctx.nbClients}

Réponds à cette question avec des insights concrets et des recommandations actionnables :
${inp}`,
  };

  const buildContext = () => ({
    projets: projets.slice(0,5).map(p=>`${p.nom} (${p.pole}, ${p.montant}€)`).join(", "),
    nbProjets: projets.length,
    caTotal: projets.reduce((s,p)=>s+p.montant,0),
    nbFacts: factures.length,
    caMois: factures.reduce((s,f)=>s+f.montant,0),
    nbCmd3d: commandes3d.length,
    nbClients: clients.length,
  });

  const ask = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setResult("");
    const ctx = buildContext();
    const prompt = PROMPTS[mode](input, ctx);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",
          max_tokens:1000,
          messages:[{role:"user",content:prompt}]
        })
      });
      const data = await res.json();
      const text = data.content?.find(b=>b.type==="text")?.text || "Erreur de réponse.";
      setResult(text);
      setHistory(h=>[{mode,input,result:text,date:new Date().toLocaleTimeString("fr-FR")}, ...h.slice(0,9)]);
    } catch(e) {
      setResult("Erreur de connexion. Vérifiez votre connexion internet.");
    }
    setLoading(false);
  };

  const modeActif = MODES.find(m=>m.id===mode);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {/* Header IA */}
      <div style={{background:`linear-gradient(135deg,${T.ink} 0%,#1A1520 100%)`,borderRadius:14,padding:"24px 28px",position:"relative",overflow:"hidden"}}>
        <div style={{position:"absolute",top:-20,right:-20,width:120,height:120,background:"#7C3AED",borderRadius:"50%",opacity:.08}}/>
        <p style={{fontSize:10,fontWeight:700,letterSpacing:".14em",textTransform:"uppercase",color:"#A78BFA",marginBottom:6}}>Empire Pilotage  Assistant IA</p>
        <h2 style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#fff",fontWeight:400,marginBottom:8}}>Intelligence artificielle</h2>
        <p style={{fontSize:13,color:"#9B9088",maxWidth:560}}>Gagnez du temps sur vos devis, appels d'offres, rédactions et analyses. Propulsé par Claude.</p>
      </div>

      {/* Sélection mode */}
      <div style={{display:"grid",gridTemplateColumns:isMobile?"1fr":isTablet?"repeat(2,1fr)":"repeat(3,1fr)",gap:10}}>
        {MODES.map(m=>(
          <button key={m.id} onClick={()=>{setMode(m.id);setResult("");setInput("");}}
            style={{background:mode===m.id?T.surfaceAlt:T.surface,border:`2px solid ${mode===m.id?"#7C3AED":T.border}`,borderRadius:12,padding:"14px 16px",cursor:"pointer",textAlign:"left",transition:"all .15s"}}>
            <p style={{fontSize:20,marginBottom:6}}>{m.icon}</p>
            <p style={{fontSize:12,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif",marginBottom:3}}>{m.label}</p>
            <p style={{fontSize:11,color:T.inkFaint,lineHeight:1.5}}>{m.desc}</p>
          </button>
        ))}
      </div>

      {/* Zone de saisie */}
      <Card>
        <div style={{display:"flex",gap:8,alignItems:"flex-start",marginBottom:8}}>
          <span style={{fontSize:20}}>{modeActif?.icon}</span>
          <div>
            <p style={{fontSize:13,fontWeight:700,color:T.ink,fontFamily:"Syne,sans-serif"}}>{modeActif?.label}</p>
            <p style={{fontSize:12,color:T.inkFaint}}>{modeActif?.desc}</p>
          </div>
        </div>
        <textarea value={input} onChange={e=>setInput(e.target.value)}
          placeholder={
            mode==="devis"?"Ex: Rendu photoréaliste d'un columbarium 24 cases pour mairie, livraison sous 2 semaines..." :
            mode==="ao"?"Collez ici le texte de l'appel d'offres..." :
            mode==="redaction"?"Collez ici l'objet ou le texte de l'AO..." :
            mode==="tarif"?"Ex: Plans techniques d'une extension funéraire 200m², 3 bâtiments, cotations complètes..." :
            mode==="desc"?"Ex: columbarium granit, rendu 3D, Solidworks, mairie Nancy, 2025..." :
            "Ex: Quel est mon pôle le plus rentable ? Combien j'ai facturé ce trimestre ?..."
          }
          rows={5}
          style={{width:"100%",padding:"12px 14px",fontSize:13,fontFamily:"Syne,sans-serif",border:`1px solid ${T.border}`,borderRadius:10,background:T.surfaceAlt,color:T.ink,outline:"none",resize:"vertical",lineHeight:1.7,marginBottom:12}}/>
        <div style={{display:"flex",justifyContent:"flex-end"}}>
          <button onClick={ask} disabled={loading||!input.trim()}
            style={{background:loading||!input.trim()?"#7C3AED55":"#7C3AED",color:"#fff",border:"none",borderRadius:10,padding:"11px 28px",cursor:loading||!input.trim()?"not-allowed":"pointer",fontSize:13,fontFamily:"Syne,sans-serif",fontWeight:700,display:"flex",alignItems:"center",gap:8}}>
            {loading ? (
              <><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="8" cy="8" r="6"/></svg>Analyse en cours…</>
            ) : (
              <><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><line x1="2" y1="8" x2="14" y2="8"/><polyline points="9,3 14,8 9,13"/></svg>Analyser avec l'IA</>
            )}
          </button>
        </div>

        {/* Résultat */}
        {result && (
          <div style={{marginTop:16,background:T.surfaceAlt,borderRadius:10,padding:"18px 20px",border:`1px solid ${"#7C3AED"}33`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <p style={{fontSize:11,fontWeight:700,color:"#7C3AED",textTransform:"uppercase",letterSpacing:".08em",fontFamily:"Syne,sans-serif"}}>Résultat IA</p>
              <button onClick={()=>{navigator.clipboard.writeText(result);}}
                style={{background:"rgba(124,58,237,.1)",border:"1px solid rgba(124,58,237,.2)",borderRadius:6,padding:"3px 10px",cursor:"pointer",fontSize:11,color:"#7C3AED",fontFamily:"Syne,sans-serif"}}>
                📋 Copier
              </button>
            </div>
            <pre style={{fontSize:13,color:T.inkMuted,lineHeight:1.8,whiteSpace:"pre-wrap",fontFamily:"Syne,sans-serif"}}>{result}</pre>
          </div>
        )}
      </Card>

      {/* Historique */}
      {history.length>0 && (
        <Card>
          <Stitle>Historique des analyses</Stitle>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {history.map((h,i)=>(
              <div key={i} onClick={()=>{setMode(h.mode);setInput(h.input);setResult(h.result);}}
                style={{padding:"10px 14px",background:T.surfaceAlt,borderRadius:8,border:`1px solid ${T.border}`,cursor:"pointer"}}
                onMouseEnter={e=>e.currentTarget.style.borderColor="#7C3AED44"}
                onMouseLeave={e=>e.currentTarget.style.borderColor=T.border}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                  <span style={{fontSize:11,fontWeight:700,color:"#7C3AED",fontFamily:"Syne,sans-serif"}}>{MODES.find(m=>m.id===h.mode)?.icon} {MODES.find(m=>m.id===h.mode)?.label}</span>
                  <span style={{fontSize:10,color:T.inkFaint,fontFamily:"Syne,sans-serif"}}>{h.date}</span>
                </div>
                <p style={{fontSize:12,color:T.inkMuted,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h.input}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

export default PageIA;
