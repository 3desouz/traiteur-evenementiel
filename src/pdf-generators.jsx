// ─── GÉNÉRATEURS PDF & EMAIL ─────────────────────────────────────────────────
import { T } from "./theme.js";
import { fmt, fmtDate, calcLigne, calcHT, calcTVA, calcTTC } from "./utils.jsx";

function genererDevisPDF(devis, client) {
  const ht  = calcHT(devis.lignes);
  const tva = calcTVA(devis.lignes);
  const ttc = calcTTC(devis.lignes);
  const dateEmission = new Date(devis.dateCreation).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
  const dateValidite = new Date(devis.dateValidite).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"});
  const statutColor = devis.statut==="Accepté"?"#4F8A5F":devis.statut==="Refusé"?"#A03030":"#B87C30";
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/><title>Devis ${devis.numero}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Syne:wght@400;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Syne,sans-serif;color:#1E1A17;background:#fff;font-size:13px}
.page{padding:48px;max-width:900px;margin:0 auto}
.header{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:28px;border-bottom:3px solid #B8954A;margin-bottom:32px}
.empire{font-family:"Playfair Display",serif;font-size:32px;color:#B8954A}
.sub{font-size:9px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#9B9088;margin-top:4px}
.contact{font-size:11px;color:#6B6259;line-height:2;margin-top:8px}
.dr{text-align:right}
.dr h1{font-family:"Playfair Display",serif;font-size:36px;font-weight:400;color:#1E1A17}
.dr .ref{font-size:13px;color:#9B9088;margin-top:6px;font-weight:600}
.dr .dates{font-size:12px;color:#9B9088;margin-top:4px;line-height:1.9}
.badge{display:inline-block;margin-top:10px;padding:4px 14px;border-radius:20px;font-size:11px;font-weight:700;border:2px solid ${statutColor};color:${statutColor}}
.bande{height:4px;background:linear-gradient(90deg,#B8954A,#8A6E30,#B8954A);margin-bottom:32px;border-radius:2px}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-bottom:24px}
.plabel{font-size:9px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#9B9088;margin-bottom:8px;padding-bottom:4px;border-bottom:1px solid #ECE6DF}
.pnom{font-size:16px;font-weight:700;color:#1E1A17;margin-bottom:4px;font-family:"Playfair Display",serif}
.pdetail{font-size:12px;color:#6B6259;line-height:1.8}
.objet{background:linear-gradient(135deg,#F0EBE3,#EDE7DF);border-radius:10px;padding:18px 22px;margin-bottom:24px;border-left:4px solid #B8954A}
.olabel{font-size:9px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#9B9088;margin-bottom:6px}
.otext{font-size:16px;font-weight:600;color:#1E1A17}
.twrap{margin-bottom:28px;border-radius:10px;overflow:hidden;border:1px solid #D9D0C8}
table{width:100%;border-collapse:collapse}
thead tr{background:#1E1A17}
thead th{color:#F5EDDA;padding:11px 14px;text-align:left;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
thead th.r{text-align:right}
tbody tr:nth-child(even){background:#FAF7F4}
td{padding:12px 14px;font-size:12px;border-bottom:1px solid #ECE6DF}
td.r{text-align:right;font-variant-numeric:tabular-nums}
td.m{color:#9B9088;font-size:11px}
.tzone{display:flex;justify-content:flex-end;margin-bottom:28px}
.totaux{width:320px;border-radius:10px;overflow:hidden;border:1px solid #D9D0C8}
.tr{display:flex;justify-content:space-between;padding:10px 16px;font-size:13px;background:#FAF7F4;border-bottom:1px solid #ECE6DF}
.tr.ttc{background:#1E1A17;color:#F5EDDA;font-family:"Playfair Display",serif;font-size:18px;border:none;padding:14px 16px}
.notes{background:#F0EBE3;border-radius:10px;padding:18px 22px;margin-bottom:28px}
.nlabel{font-size:9px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#9B9088;margin-bottom:8px}
.sigs{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:32px}
.sig{border:1px solid #D9D0C8;border-radius:10px;padding:18px;min-height:100px;background:#FAF7F4}
.slabel{font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9B9088}
.smention{font-size:11px;color:#9B9088;font-style:italic;margin-top:4px}
.cgv{background:#F0EBE3;border-radius:10px;padding:18px 22px;margin-bottom:28px}
.clabel{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9B9088;margin-bottom:8px}
.ctext{font-size:10px;color:#9B9088;line-height:1.8;columns:2;gap:20px}
.footer{padding-top:16px;border-top:2px solid #ECE6DF;display:flex;justify-content:space-between}
.fl{font-size:10px;color:#9B9088;line-height:1.8}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:24px}}
</style></head><body><div class="page">

<div class="header">
  <div><div class="empire">Empire</div><div class="sub">Infographie  BTP  Impression 3D</div>
  <div class="contact">contact@empire-pilotage.fr<br/>Grand Est, France<br/>SIRET : 000 000 000 00000<br/>TVA : FR00 000 000 000</div></div>
  <div class="dr"><h1>Devis</h1><div class="ref">${devis.numero}</div>
  <div class="dates">Émis le ${dateEmission}<br/>Valable jusqu'au ${dateValidite}</div>
  <div class="badge">${devis.statut}</div></div>
</div>
<div class="bande"></div>

<div class="parties">
  <div><div class="plabel">Prestataire</div><div class="pnom">Empire Pilotage</div>
  <div class="pdetail">SASU Infographie / BTP Associé<br/>Grand Est, France<br/>contact@empire-pilotage.fr</div></div>
  <div><div class="plabel">Client</div><div class="pnom">${client?.nom||"—"}</div>
  <div class="pdetail">${client?.ville||""}<br/>${client?.contact||""}<br/>${client?.siren?"SIREN : "+client.siren:""}</div></div>
</div>

<div class="objet"><div class="olabel">Objet</div><div class="otext">${devis.objet}</div></div>

<div class="twrap"><table>
  <thead><tr><th style="width:40%">Désignation</th><th class="r">Qté</th><th>Unité</th><th class="r">P.U. HT</th><th class="r">TVA</th><th class="r">Total HT</th></tr></thead>
  <tbody>${devis.lignes.map(l=>`<tr><td>${l.desc}</td><td class="r">${l.qte}</td><td class="m">${l.unite}</td><td class="r">${l.prixUnit.toLocaleString("fr-FR",{minimumFractionDigits:2})} €</td><td class="r m">${l.tva}%</td><td class="r"><strong>${calcLigne(l).toLocaleString("fr-FR",{minimumFractionDigits:2})} €</strong></td></tr>`).join("")}</tbody>
</table></div>

<div class="tzone"><div class="totaux">
  <div class="tr"><span>Sous-total HT</span><span>${ht.toLocaleString("fr-FR",{minimumFractionDigits:2})} €</span></div>
  <div class="tr"><span>TVA (20%)</span><span>${tva.toLocaleString("fr-FR",{minimumFractionDigits:2})} €</span></div>
  <div class="tr ttc"><span>Total TTC</span><span style="color:#B8954A">${ttc.toLocaleString("fr-FR",{minimumFractionDigits:2})} €</span></div>
</div></div>

${devis.notes?`<div class="notes"><div class="nlabel">Conditions particulières</div><div style="font-size:12px;color:#6B6259;line-height:1.8">${devis.notes}</div></div>`:""}

<div class="sigs">
  <div class="sig"><div class="slabel">Bon pour accord — Client</div><div class="smention">Date, signature et cachet obligatoires</div></div>
  <div class="sig"><div class="slabel">Empire Pilotage</div><div class="smention">Date, signature et cachet</div></div>
</div>

<div class="cgv"><div class="clabel">Conditions générales</div>
<div class="ctext">Devis valable 30 jours. Tout devis accepté engage les deux parties. Acompte de 30% à la commande. Solde exigible à réception. Retard de paiement : pénalités de 1,5%/mois. Les travaux restent propriété d'Empire Pilotage jusqu'au paiement intégral. Tout litige soumis au tribunal compétent du siège social. Prix HT, TVA applicable selon réglementation en vigueur. Empire Pilotage se réserve le droit de sous-traiter certaines prestations.</div>
</div>

<div class="footer">
  <div class="fl">Empire Pilotage  SASU Infographie / BTP Associé<br/>SIRET : 000 000 000 00000  TVA : FR00 000 000 000</div>
  <div class="fl" style="text-align:right">${devis.numero}<br/>Émis le ${dateEmission}</div>
</div>

</div></body></html>`;
  const w = window.open("","_blank");
  if (w) { w.document.write(html); w.document.close(); setTimeout(()=>w.print(),600); }
}

function genererFicheChantier(projet, client) {
  const dateAujourdhui = new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  const joursRestants = projet.date ? Math.ceil((new Date(projet.date)-new Date())/86400000) : null;
  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/>
<title>Fiche Chantier — ${projet.nom}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Syne:wght@400;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Syne,sans-serif;color:#1E1A17;background:#fff;font-size:13px}
.page{padding:40px;max-width:850px;margin:0 auto}
.header{background:#1E1A17;color:#fff;padding:24px 28px;border-radius:12px;margin-bottom:28px;display:flex;justify-content:space-between;align-items:flex-start}
.ht{font-family:"Playfair Display",serif;font-size:24px;color:#F5EDDA;font-weight:400}
.hs{font-size:11px;color:#9B9088;margin-top:4px}
.hnom{font-size:16px;font-weight:700;color:#B8954A;margin-top:8px}
.token{background:#B8954A;color:#fff;border-radius:8px;padding:8px 16px;font-size:12px;font-weight:700;letter-spacing:.08em;text-align:center}
.token-label{font-size:9px;opacity:.7;margin-bottom:4px;text-transform:uppercase;letter-spacing:.1em}
.sav{background:#F2D8D8;border:2px solid #A03030;border-radius:8px;padding:12px 16px;color:#A03030;font-weight:700;font-size:13px;margin-bottom:20px;display:flex;align-items:center;gap:10px}
.section{margin-bottom:20px;border-radius:10px;overflow:hidden;border:1px solid #D9D0C8}
.stitle{background:#F0EBE3;padding:10px 16px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#6B6259;border-bottom:1px solid #D9D0C8;border-left:4px solid #B8954A}
.sbody{padding:16px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.field label{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#9B9088;display:block;margin-bottom:4px}
.field p{font-size:13px;color:#1E1A17;font-weight:600}
.prog{height:10px;background:#ECE6DF;border-radius:5px;overflow:hidden;margin-top:6px}
.prog-bar{height:100%;background:${projet.avancement===100?"#4F8A5F":"#B8954A"};border-radius:5px}
.checklist{list-style:none;display:flex;flex-direction:column;gap:0}
.cli{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px solid #ECE6DF;font-size:12px;color:#1E1A17}
.cli:last-child{border-bottom:none}
.cb{width:18px;height:18px;border:2px solid #D9D0C8;border-radius:4px;flex-shrink:0;margin-top:1px}
.urgence{background:#fff;border:2px solid #A03030;border-radius:10px;padding:16px 18px;margin-bottom:20px}
.ut{color:#A03030;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px}
.uc{font-size:13px;font-weight:600;color:#1E1A17;margin-bottom:6px}
.footer{margin-top:28px;padding-top:14px;border-top:2px solid #ECE6DF;display:flex;justify-content:space-between;font-size:10px;color:#9B9088}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:20px}}
</style></head><body><div class="page">

<div class="header">
  <div>
    <div class="ht">Fiche Chantier Poseur</div>
    <div class="hs">Empire Pilotage  BTP  Document confidentiel</div>
    <div class="hnom">${projet.nom}</div>
    <div style="font-size:11px;color:#9B9088;margin-top:6px">Imprimé le ${dateAujourdhui}</div>
  </div>
  <div class="token">
    <div class="token-label">Référence</div>
    PSR-${new Date().getFullYear()}-${String(projet.id).slice(-4)||"0001"}
  </div>
</div>

${projet.sav?'<div class="sav">⚠ DOSSIER SAV — Intervention après-vente. Vérifier les instructions spécifiques avant démarrage.</div>':""}

<div class="section">
  <div class="stitle">Informations chantier</div>
  <div class="sbody">
    <div class="grid">
      <div class="field"><label>Nom du chantier</label><p>${projet.nom}</p></div>
      <div class="field"><label>Client</label><p>${client?.nom||"—"}</p></div>
      <div class="field"><label>Adresse d'intervention</label><p>${projet.adresse||"Non renseignée"}</p></div>
      <div class="field"><label>Date d'échéance</label><p style="color:${joursRestants!==null&&joursRestants<=7?"#A03030":"#1E1A17"}">${projet.date||"—"}${joursRestants!==null?`  J-${joursRestants}`:""}</p></div>
      <div class="field"><label>Responsable bureau</label><p>${projet.responsable||"—"}</p></div>
      <div class="field"><label>Confirmation</label><p>${projet.dateConfirmee?"✓ Confirmée":"En attente"}</p></div>
    </div>
    <div style="margin-top:14px">
      <div class="field"><label>Avancement actuel : ${projet.avancement}%</label>
      <div class="prog"><div class="prog-bar" style="width:${projet.avancement}%"></div></div></div>
    </div>
  </div>
</div>

<div class="section">
  <div class="stitle">Description des travaux</div>
  <div class="sbody"><p style="font-size:13px;line-height:1.8;color:#1E1A17">${projet.desc||"Aucune description renseignée."}</p></div>
</div>

<div class="section">
  <div class="stitle">Checklist d'intervention</div>
  <div class="sbody">
    <ul class="checklist">
      <li class="cli"><div class="cb"></div>Vérifier la conformité des plans avec le terrain avant démarrage</li>
      <li class="cli"><div class="cb"></div>Prendre photos AVANT intervention (état initial du site)</li>
      <li class="cli"><div class="cb"></div>Vérifier l'approvisionnement en matériaux</li>
      <li class="cli"><div class="cb"></div>Respecter les cotes indiquées sur les plans d'exécution</li>
      <li class="cli"><div class="cb"></div>Protéger les éléments voisins pendant les travaux</li>
      <li class="cli"><div class="cb"></div>Prendre photos EN COURS (fondations, pose, étapes clés)</li>
      <li class="cli"><div class="cb"></div>Vérifier les finitions : joints, niveaux, aplombs, propreté</li>
      <li class="cli"><div class="cb"></div>Prendre photos APRÈS livraison (état final propre)</li>
      <li class="cli"><div class="cb"></div>Faire signer le bon de réception au responsable du site</li>
      <li class="cli"><div class="cb"></div>Mettre à jour l'avancement dans l'application Empire</li>
    </ul>
  </div>
</div>

<div class="urgence">
  <div class="ut">🚨 Contacts urgence</div>
  <div class="uc">Bureau Empire Pilotage : 06 00 00 00 01</div>
  <div class="uc">Client (${client?.nom||"—"}) : ${client?.contact?.split("—")[1]?.trim()||client?.tel||"Voir fiche client"}</div>
</div>

<div style="background:#F0EBE3;border-radius:10px;padding:16px 18px;margin-bottom:20px">
  <div style="font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#9B9088;margin-bottom:8px">Notes supplémentaires</div>
  <div style="min-height:60px;font-size:12px;color:#9B9088;font-style:italic">${projet.notesSav||"—"}</div>
</div>

<div class="footer">
  <div>Fiche confidentielle Empire Pilotage  Usage réservé aux équipes de pose</div>
  <div>${dateAujourdhui}</div>
</div>

</div></body></html>`;
  const w = window.open("","_blank");
  if (w) { w.document.write(html); w.document.close(); setTimeout(()=>w.print(),600); }
}

function genererEmailPoseur(poseur, projetsPosteur, clients) {
  const semainePro = new Date();
  semainePro.setDate(semainePro.getDate() + (1 + 7 - semainePro.getDay()) % 7); // lundi prochain
  const lundiStr = semainePro.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});
  const dimanche = new Date(semainePro); dimanche.setDate(dimanche.getDate()+6);
  const dimancheStr = dimanche.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"});

  const chantiersSemaine = projetsPosteur.filter(p=>{
    if (!p.date) return false;
    const d = new Date(p.date);
    return d >= semainePro && d <= dimanche;
  });

  const lignesChantiers = chantiersSemaine.length > 0
    ? chantiersSemaine.map(p=>{
        const cl = clients.find(c=>c.id===p.client);
        return "— "+p.nom+"\n   Client : "+(cl?.nom||"—")+"\n   Adresse : "+(p.adresse||"À confirmer")+"\n   Échéance : "+p.date+"\n   Avancement actuel : "+p.avancement+"%\n   Description : "+(p.desc||"—");
      }).join("\n\n")
    : "Aucun chantier avec échéance cette semaine. Contactez le bureau pour le planning.";

  const lienPosteur = `${window.location.origin}?page=poseur`;
  const sujet = `Planning chantiers — semaine du ${lundiStr}`;
  const corps = "Bonjour "+(poseur.nom||poseur.email)+",\n\nVoici votre planning pour la semaine du "+lundiStr+" au "+dimancheStr+" :\n\n"+lignesChantiers+"\n\n---\nRetrouvez toutes vos fiches chantier en ligne :\n"+lienPosteur+"\n\nBonne semaine,\nEmpire Pilotage";

  const mailtoUrl = `mailto:${poseur.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
  window.open(mailtoUrl);
}

function genererRapportMensuel(projets, factures, commandes3d, archives, mois, annee) {
  const nomMois = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"][mois];

  // Filtrer données du mois
  const projsMois  = projets.filter(p=>{ const d=new Date(p.date||p.datedemande||""); return d.getMonth()===mois&&d.getFullYear()===annee; });
  const factsMois  = factures.filter(f=>{ const d=new Date(f.dateEmission||f.date_emise||""); return d.getMonth()===mois&&d.getFullYear()===annee; });
  const cmd3dMois  = commandes3d.filter(c=>{ const d=new Date(c.date||c.datedemande||""); return d.getMonth()===mois&&d.getFullYear()===annee; });
  const archMois   = archives.filter(a=>{ const d=new Date(a.dateFin||""); return d.getMonth()===mois&&d.getFullYear()===annee; });

  const caFacture  = factsMois.reduce((s,f)=>s+f.montant,0);
  const caEncaisse = factsMois.filter(f=>f.statut==="Payée").reduce((s,f)=>s+f.montant,0);
  const caCmd3d    = cmd3dMois.reduce((s,c)=>s+c.montant,0);
  const benef3d    = cmd3dMois.reduce((s,c)=>s+( c.benefice||0),0);
  const hTravail   = projsMois.reduce((s,p)=>s+(p.heuresSaisies||0),0);
  const projTermin = archMois.length;

  const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/>
<title>Rapport ${nomMois} ${annee} — Empire Pilotage</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Syne:wght@400;600;700&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Syne,sans-serif;color:#1E1A17;background:#fff;font-size:13px}
.page{padding:48px;max-width:900px;margin:0 auto}
.header{background:#1E1A17;border-radius:12px;padding:28px 32px;margin-bottom:32px;display:flex;justify-content:space-between;align-items:flex-end}
.h-left h1{font-family:"Playfair Display",serif;font-size:32px;color:#B8954A;font-weight:400}
.h-left p{font-size:13px;color:#9B9088;margin-top:6px}
.h-right{text-align:right;font-size:12px;color:#6B6259;line-height:1.9}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:32px}
.kpi{background:#F0EBE3;border-radius:10px;padding:18px 20px;border-left:4px solid #B8954A}
.kpi-val{font-family:"Playfair Display",serif;font-size:26px;color:#B8954A;font-weight:400}
.kpi-lab{font-size:10px;font-weight:700;color:#9B9088;text-transform:uppercase;letter-spacing:.1em;margin-top:4px}
.kpi-sub{font-size:11px;color:#9B9088;margin-top:2px}
.section{margin-bottom:28px}
.s-title{font-size:10px;font-weight:700;color:#9B9088;text-transform:uppercase;letter-spacing:.12em;margin-bottom:14px;padding-bottom:8px;border-bottom:2px solid #F0EBE3}
table{width:100%;border-collapse:collapse;margin-bottom:8px}
thead tr{background:#1E1A17}
thead th{color:#F5EDDA;padding:9px 12px;text-align:left;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
tbody tr:nth-child(even){background:#FAF7F4}
td{padding:9px 12px;font-size:12px;border-bottom:1px solid #ECE6DF}
.pole{display:inline-block;padding:2px 10px;border-radius:10px;font-size:10px;font-weight:700}
.bande{height:3px;background:linear-gradient(90deg,#B8954A,#8A6E30,#B8954A);margin-bottom:28px;border-radius:2px}
.footer{padding-top:16px;border-top:1px solid #ECE6DF;display:flex;justify-content:space-between;font-size:10px;color:#9B9088}
@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{padding:24px}}
</style></head><body><div class="page">

<div class="header">
  <div class="h-left">
    <h1>Rapport Mensuel</h1>
    <p>${nomMois} ${annee}  Empire Pilotage</p>
  </div>
  <div class="h-right">
    Généré le ${new Date().toLocaleDateString("fr-FR")}<br/>
    SASU Infographie / BTP Associé<br/>
    Grand Est, France
  </div>
</div>
<div class="bande"></div>

<div class="kpis">
  <div class="kpi"><div class="kpi-val">${caFacture.toLocaleString("fr-FR")} €</div><div class="kpi-lab">CA facturé</div><div class="kpi-sub">${factsMois.length} factures émises</div></div>
  <div class="kpi"><div class="kpi-val">${caEncaisse.toLocaleString("fr-FR")} €</div><div class="kpi-lab">CA encaissé</div><div class="kpi-sub">${factsMois.filter(f=>f.statut==="Payée").length} factures payées</div></div>
  <div class="kpi"><div class="kpi-val">${projTermin}</div><div class="kpi-lab">Projets livrés</div><div class="kpi-sub">${hTravail}h de travail saisies</div></div>
  <div class="kpi"><div class="kpi-val">${caCmd3d.toLocaleString("fr-FR")} €</div><div class="kpi-lab">CA Impression 3D</div><div class="kpi-sub">Bénéfice : ${benef3d.toLocaleString("fr-FR")} €</div></div>
  <div class="kpi"><div class="kpi-val">${projsMois.length}</div><div class="kpi-lab">Projets actifs</div><div class="kpi-sub">Sur le mois</div></div>
  <div class="kpi"><div class="kpi-val">${factsMois.filter(f=>f.statut==="En retard").length}</div><div class="kpi-lab">Factures en retard</div><div class="kpi-sub">${factsMois.filter(f=>f.statut==="En retard").reduce((s,f)=>s+f.montant,0).toLocaleString("fr-FR")} € en attente</div></div>
</div>

${factsMois.length>0?`
<div class="section">
  <div class="s-title">Factures du mois</div>
  <table>
    <thead><tr><th>Réf</th><th>Pôle</th><th>Description</th><th>Montant</th><th>Statut</th></tr></thead>
    <tbody>
      ${factsMois.map(f=>`<tr>
        <td style="font-weight:700;color:#B8954A">${f.id}</td>
        <td>${f.pole}</td>
        <td style="color:#6B6259">${f.desc||f.description||"—"}</td>
        <td style="font-weight:700">${f.montant.toLocaleString("fr-FR")} €</td>
        <td><span style="color:${f.statut==="Payée"?"#4F8A5F":f.statut==="En retard"?"#A03030":"#B87C30"};font-weight:700">${f.statut}</span></td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>`:""}

${projsMois.length>0?`
<div class="section">
  <div class="s-title">Projets actifs ce mois</div>
  <table>
    <thead><tr><th>Projet</th><th>Pôle</th><th>Statut</th><th>Avancement</th><th>Montant</th></tr></thead>
    <tbody>
      ${projsMois.map(p=>`<tr>
        <td style="font-weight:700">${p.nom}</td>
        <td>${p.pole}</td>
        <td>${p.statut}</td>
        <td>${p.avancement}%</td>
        <td style="font-weight:700;color:#B8954A">${(p.montant||0).toLocaleString("fr-FR")} €</td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>`:""}

${cmd3dMois.length>0?`
<div class="section">
  <div class="s-title">Commandes impression 3D</div>
  <table>
    <thead><tr><th>Réf</th><th>Service</th><th>Statut</th><th>Montant</th><th>Bénéfice</th></tr></thead>
    <tbody>
      ${cmd3dMois.map(c=>`<tr>
        <td style="font-family:monospace;font-size:11px;color:#9B9088">${c.id}</td>
        <td>${c.service||c.desc||"—"}</td>
        <td>${c.statut}</td>
        <td style="font-weight:700">${c.montant.toLocaleString("fr-FR")} €</td>
        <td style="color:#4F8A5F;font-weight:700">${(c.benefice||0).toLocaleString("fr-FR")} €</td>
      </tr>`).join("")}
    </tbody>
  </table>
</div>`:""}

<div class="footer">
  <div>Empire Pilotage  Rapport ${nomMois} ${annee}</div>
  <div>Document confidentiel  Usage interne</div>
</div>
</div></body></html>`;

  const w = window.open("","_blank");
  if(w){w.document.write(html);w.document.close();setTimeout(()=>w.print(),600);}
}

export { genererDevisPDF, genererFicheChantier, genererEmailPoseur, genererRapportMensuel };
