import { useEffect,useRef,useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api,{parseError} from '@/shared/services/api';
const colors={bus:'#800020',jeepney:'#2563eb',tricycle:'#c65d10'};
const empty=(type='bus')=>({type,waypoints:[],geometry:null,road_reviewed:false,transfer_terminal_id:null});
export default function RoutePathEditor({value,onChange,terminals,transport,requiresTransfer,stops}) {
 const el=useRef(null),map=useRef(null),click=useRef(null);
 const [active,setActive]=useState(0),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const fitted=useRef(false);
 const initial=useRef(value);const segments=value.segments||[];const s=segments[active];
 const patch=(next)=>onChange({...value,segments:segments.map((segment,i)=>i===active?{...segment,...next,...(Object.hasOwn(next,'geometry')&&!Object.hasOwn(next,'distance_km')?{distance_km:null}:{})}:segment)});
 click.current=(p)=>{if(s)patch({waypoints:[...s.waypoints,p],geometry:null,road_reviewed:false});};
 useEffect(()=>{const m=L.map(el.current).setView([14.3218,120.7718],14);map.current=m;L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OpenStreetMap contributors'}).addTo(m);m.on('click',e=>click.current?.([e.latlng.lng,e.latlng.lat]));const ro=new ResizeObserver(()=>m.invalidateSize());ro.observe(el.current);return()=>{ro.disconnect();m.remove();};},[]);
 useEffect(()=>{
  const layers=[];const m=map.current;if(!m)return;
  stops.forEach((stop,i)=>{
    if(stop.latitude==null||stop.longitude==null||stop.latitude===''||stop.longitude==='')return;
    const lat=Number(stop.latitude),lng=Number(stop.longitude);
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return;
    const marker=L.marker([lat,lng],{title:stop.name||'Selected stop',icon:L.divIcon({className:'',html:`<span style="display:grid;place-items:center;width:28px;height:28px;border:2px solid white;border-radius:50%;color:white;background:${colors[transport]||colors.bus}">${i===0?'O':i===stops.length-1?'D':'S'}</span>`})}).addTo(m);
    const label=document.createElement('span');label.textContent=stop.name||'Selected stop';marker.bindPopup(label);layers.push(marker);
  });
  segments.forEach((segment,index)=>{
   const color=colors[segment.type];
   if(segment.geometry)layers.push(L.polyline(segment.geometry.coordinates.map(([lng,lat])=>[lat,lng]),{color,weight:5,dashArray:segment.road_reviewed?null:'7 6'}).addTo(m));
   segment.waypoints.forEach(([lng,lat],i)=>{const marker=L.marker([lat,lng],{draggable:index===active,icon:L.divIcon({className:'',html:`<span style="display:grid;place-items:center;width:28px;height:28px;border:2px solid white;border-radius:50%;color:white;background:${color}">${i+1}</span>`}),title:`Segment ${index+1}, point ${i+1}`}).addTo(m);
    marker.on('dragend',()=>{const p=marker.getLatLng();patch({waypoints:segment.waypoints.map((v,j)=>j===i?[p.lng,p.lat]:v),geometry:null,road_reviewed:false});});layers.push(marker);});
  });
  if (!fitted.current) {
    const bounds = L.featureGroup(layers).getBounds();
    if (bounds.isValid()) { m.fitBounds(bounds.pad(.12), { maxZoom:16, animate:false }); fitted.current = true; }
  }
  return()=>layers.forEach(layer=>layer.remove());
 },[value,active,stops,transport]);
 const suggest=async()=>{setBusy(true);setMessage('');try{const r=await api.post('/admin/routes/road-preview',{waypoints:s.waypoints});patch({geometry:r.data.data.geometry,distance_km:r.data.data.distance_km,road_reviewed:false});setMessage(r.data.data.warning);}catch(e){patch({geometry:null,road_reviewed:false});setMessage(parseError(e).message);}finally{setBusy(false);}};
 return <section className="space-y-4 border-t pt-5"><h3 className="text-lg">Road route editor</h3><p className="text-sm text-muted">Click the map to add ordered road points. Drag, reorder or delete points, then request a new road suggestion. A driving suggestion is not an official PUV route. Outside-Naic destinations are permitted.</p>
  <div className="flex flex-wrap gap-2">{segments.map((seg,i)=><button type="button" key={i} className={active===i?'btn-primary':'btn-secondary'} onClick={()=>setActive(i)}>Segment {i+1} · {seg.type}</button>)}
   {(!segments.length||requiresTransfer)&&<button type="button" className="btn-secondary" onClick={()=>{onChange({...value,segments:[...segments,empty(transport)]});setActive(segments.length);}}>Add segment</button>}
   <button type="button" className="btn-secondary" onClick={()=>{onChange(initial.current);setActive(0);}}>Restore saved geometry</button></div>
  <div ref={el} className="h-80 w-full rounded-xl border" role="region" aria-label="Route editor map: click to add waypoints" />
  {s&&<>
   <div className="grid gap-3 sm:grid-cols-2"><label className="label">Segment transportation<select className="input" value={s.type} onChange={e=>patch({type:e.target.value,road_reviewed:false})}>{Object.keys(colors).map(t=><option key={t}>{t}</option>)}</select></label>
   {active>0&&<label className="label">Transfer terminal<select className="input" value={s.transfer_terminal_id||''} onChange={e=>patch({transfer_terminal_id:Number(e.target.value)||null,road_reviewed:false})}><option value="">Select terminal</option>{terminals.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}</div>
   <div className="flex flex-wrap gap-2"><button type="button" className="btn-secondary" onClick={()=>patch({waypoints:stops.filter(p=>p.latitude!==''&&p.longitude!==''&&p.latitude!=null&&p.longitude!=null).map(p=>[Number(p.longitude),Number(p.latitude)]),geometry:null,road_reviewed:false})}>Use selected stop coordinates</button><button type="button" className="btn-primary" disabled={busy||s.waypoints.length<2} onClick={suggest}>{busy?'Calculating…':'Suggest road path'}</button><button type="button" className="btn-ghost" onClick={()=>{onChange({...value,segments:segments.filter((_,i)=>i!==active)});setActive(0);}}>Remove segment</button></div>
   <p className="text-sm text-muted">Suggested trace distance: {s.geometry ? s.distance_km ?? 'Recomputed on save' : 'Unknown'} km (unapproved until reviewed).</p><ol className="space-y-2">{s.waypoints.map((p,i)=><li key={i} className="flex flex-wrap items-center gap-2 text-xs"><span>Point {i+1}: {p[1].toFixed(6)}, {p[0].toFixed(6)}</span>{[-1,1].map(d=><button type="button" key={d} className="btn-secondary btn-sm" disabled={i+d<0||i+d>=s.waypoints.length} onClick={()=>{const points=[...s.waypoints];[points[i],points[i+d]]=[points[i+d],points[i]];patch({waypoints:points,geometry:null,road_reviewed:false});}}>{d<0?'Up':'Down'}</button>)}<button type="button" className="btn-secondary btn-sm" onClick={()=>patch({waypoints:s.waypoints.filter((_,j)=>j!==i),geometry:null,road_reviewed:false})}>Delete point</button></li>)}</ol>
   <label className="label">Import / replace documented GeoJSON LineString<textarea className="input font-mono text-xs" rows={4} key={JSON.stringify(s.geometry)} defaultValue={s.geometry?JSON.stringify(s.geometry):''} onBlur={e=>{if(!e.target.value.trim()){patch({geometry:null,road_reviewed:false});return;}try{const g=JSON.parse(e.target.value);if(g.type!=='LineString'||!Array.isArray(g.coordinates)||g.coordinates.length<2||g.coordinates.length>20000||!g.coordinates.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90))throw Error();patch({geometry:g,road_reviewed:false});setMessage('Imported trace needs road and service review.');}catch{setMessage('Invalid GeoJSON. The saved trace has not been replaced.');}}} /></label>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.road_reviewed} onChange={e=>patch({road_reviewed:e.target.checked})}/>I reviewed this road trace against authorized service evidence.</label>
  </>}
  <label className="label">Route evidence / authorization reference<textarea className="input" maxLength={5000} value={value.evidence_reference||''} onChange={e=>onChange({...value,evidence_reference:e.target.value})}/></label>
  <p role="status" className="text-sm text-muted">{message||'Orange: tricycle · Blue: jeepney · Maroon: bus. Unknown road distance stays empty until geometry is approved.'}</p>
 </section>;
}
