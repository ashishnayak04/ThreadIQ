"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Camera, Check, Shirt, Trash2, Upload, ArrowUpRight } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { LiveFittingRoom } from "@/components/studio/live-fitting-room";
import { preparePhoto } from "@/lib/prepare-photo";
import { categories, occasions, weatherTypes, parseWardrobe, serializeWardrobe, planOutfit, WARDROBE_KEY, type Category, type Occasion, type Weather, type Piece } from "@/lib/style/local-wardrobe";

const label = "block space-y-1 text-xs font-semibold uppercase tracking-wider";
const field = "min-h-11 w-full border border-[#d8d4ca] bg-white px-3 text-sm normal-case tracking-normal font-normal rounded-sm focus-visible:outline-2";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm bg-[#202820] px-5 text-sm font-medium text-white hover:bg-[#3f4f3c] disabled:opacity-50";
const secondary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-[#c8c8bd] px-4 text-sm font-medium hover:bg-[#f0eee7] disabled:opacity-50";

function PieceImage({ piece, className = "" }: {piece: Piece; className?: string}) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={piece.photo} alt={piece.name} className={className} />;
}

export function LocalStudio() {
  const [mode, setMode] = useState<"closet"|"preview"|"planner">("closet");
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("top");
  const [pieceOccasion, setPieceOccasion] = useState<Occasion>("everyday");
  const [photo, setPhoto] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");
  const [camera, setCamera] = useState(false);
  const [occasion, setOccasion] = useState<Occasion>("everyday");
  const [weather, setWeather] = useState<Weather>("mild");
  const [plan, setPlan] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Storage is only read after hydration; this browser's wardrobe is never sent to the server.
    const initialize = window.setTimeout(() => {
      try { setPieces(parseWardrobe(localStorage.getItem(WARDROBE_KEY))); }
      catch { setError("Device storage is unavailable. You can still preview the app."); }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(initialize);
  }, []);

  function persist(next: Piece[]) {
    try {
      localStorage.setItem(WARDROBE_KEY, serializeWardrobe(next));
      setPieces(next); setError(""); return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save on this device."); return false;
    }
  }
  async function loadPhoto(file: File | undefined) {
    if (!file) return;
    setBusy(true); setPhoto(""); setError(""); setMessage("");
    try { const prepared = await preparePhoto(file); setPhoto(prepared.dataUrl); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not open photo."); }
    finally { setBusy(false); }
  }
  function add() {
    if (!photo || !name.trim()) { setError("Add a name and photo first."); return; }
    const piece: Piece = { id: crypto.randomUUID(), name: name.trim().slice(0,80), category, occasion: pieceOccasion, photo };
    if (persist([...pieces, piece])) { setPhoto(""); setName(""); if(fileInput.current) fileInput.current.value=""; setMessage("Piece added to your device wardrobe."); }
  }
  function changeMode(next: typeof mode) { setCamera(false); setMode(next); setMessage(""); setError(""); setConfirmClear(false); }
  function choose(piece: Piece) { changeMode("preview"); setSelected(piece.id); }
  const top = pieces.find(p => p.id === selected && p.category === "top");
  const outfit = planOutfit(pieces, occasion, weather);
  const modes = [{id:"closet" as const, title:"Wardrobe", desc:"Build your collection"}, {id:"preview" as const,title:"Fitting room",desc:"Live top preview"}, {id:"planner" as const,title:"Ask ThreadIQ",desc:"Plan your outfit"}];

  return <main className="min-h-dvh bg-[#f8f7f2] text-[#242922]">
    <header className="border-b border-[#dcd9d0]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <Link href="/" aria-label="ThreadIQ home"><Logo /></Link>
        <Link href="/login" className="flex items-center gap-1 text-xs font-semibold underline underline-offset-4 sm:text-sm">Account workspace <ArrowUpRight size={15}/></Link>
      </div>
    </header>
    <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#dcd9d0] pb-7">
        <div><p className="mb-3 text-xs font-semibold tracking-[.22em] uppercase text-[#62705e]">Your personal fitting studio</p><h1 className="font-display text-4xl leading-tight sm:text-5xl">Wear what you own.</h1><p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5d6458] sm:text-base">Collect your clothes, preview a top on your camera, and put together outfits with practical styling rules. Start without an account.</p></div>
        <span className="flex items-center gap-2 text-xs font-medium text-[#52604e]"><span className="size-2 rounded-full bg-[#52604e]"/> Device-only workspace</span>
      </div>
      <nav className="mb-7 grid grid-cols-3 border-b border-[#dcd9d0]" aria-label="Studio tools">
        {modes.map(({id,title,desc},i)=><button key={id} onClick={()=>changeMode(id)} aria-current={mode===id?"page":undefined} className={"min-h-20 border-b-2 p-3 text-left sm:p-5 "+(mode===id?"border-[#202820] bg-[#ecefe6]":"border-transparent hover:bg-[#efeee6]")}>
          <span className="block text-[10px] font-mono text-[#62685d]">0{i+1}</span><span className="block text-sm font-semibold sm:text-base">{title}</span><span className="hidden text-xs text-[#62685d] sm:block">{desc}</span></button>)}
      </nav>
      {message && <p role="status" className="mb-4 flex items-center gap-2 text-sm text-[#496244]"><Check size={16}/>{message}</p>}
      {error && <p role="alert" className="mb-4 border-l-2 border-[#a43c2a] bg-[#f9eee9] p-3 text-sm text-[#a43c2a]">{error}</p>}
      {mode==="closet" && <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        <section className="h-fit border border-[#dcd9d0] bg-white p-5">
          <p className="mb-1 text-xs font-semibold tracking-widest text-[#62705e] uppercase">Add a piece</p><h2 className="font-display mb-5 text-2xl">Your next outfit starts here.</h2>
          <div className="space-y-4">
            <label className={label}>Garment photo<input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void loadPhoto(e.target.files?.[0])} className="sr-only"/></label>
            <button onClick={()=>fileInput.current?.click()} className="flex min-h-32 w-full flex-col items-center justify-center gap-2 overflow-hidden border border-dashed border-[#afb6a6] bg-[#f6f7f2] p-3 text-sm">
              {photo ? <PieceImage piece={{photo,name:"Selected garment",category,occasion:pieceOccasion,id:"preview"}} className="h-32 w-full object-contain"/> : <><Upload size={22}/>{busy?"Preparing photo…":"Choose photo"}</>}
            </button>
            <label className={label}>Piece name<input className={field} value={name} maxLength={80} onChange={e=>setName(e.target.value)} placeholder="e.g. Olive crew-neck"/></label>
            <label className={label}>Category<select className={field} value={category} onChange={e=>setCategory(e.target.value as Category)}>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label>
            <label className={label}>Best occasion<select className={field} value={pieceOccasion} onChange={e=>setPieceOccasion(e.target.value as Occasion)}>{occasions.map(o=><option key={o}>{o}</option>)}</select></label>
            <button disabled={!ready||busy} onClick={add} className={primary+" w-full"}>Add to wardrobe <ArrowRight size={16}/></button>
            <p className="text-xs leading-relaxed text-[#646b60]">JPG, PNG or WebP, at least 256 × 256. Your photos stay in browser storage on this device. Clearing site data removes them.</p>
          </div>
        </section>
        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-2xl">Your collection <span className="font-sans text-sm text-[#62685d]">({pieces.length})</span></h2>
          {pieces.length>0 && (confirmClear ? <span className="flex gap-2"><button className={secondary} onClick={()=>{ if(persist([])){ setSelected(""); setConfirmClear(false); setMessage("Device wardrobe cleared."); } }}>Confirm delete all</button><button className={secondary} onClick={()=>setConfirmClear(false)}>Cancel</button></span>:<button className="text-xs underline underline-offset-4" onClick={()=>setConfirmClear(true)}>Clear device wardrobe</button>)}</div>
          {!pieces.length ? <div className="border border-[#dcd9d0] p-14 text-center"><Shirt className="mx-auto mb-3 text-[#75816e]" size={35}/><h3 className="font-display text-xl">A fresh wardrobe</h3><p className="mt-2 text-sm text-[#62685d]">Add a top and some other pieces to start planning.</p></div> :
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{pieces.map(p=><article className="border border-[#dcd9d0] bg-white" key={p.id}><PieceImage piece={p} className="aspect-square w-full bg-[#f1f1ea] object-contain"/><div className="p-3"><p className="text-[10px] uppercase tracking-wider text-[#697265]">{p.category} · {p.occasion}</p><h3 className="mt-1 break-words text-sm font-semibold">{p.name}</h3><div className="mt-3 flex flex-wrap items-center justify-between gap-2">{p.category==="top"&&<button onClick={()=>choose(p)} className="text-xs font-semibold underline underline-offset-4">Preview top</button>}<button className="ml-auto p-1 text-[#6b6a60]" aria-label={"Remove "+p.name} onClick={()=>{if(persist(pieces.filter(x=>x.id!==p.id))&&selected===p.id){setSelected("");setCamera(false);}}}><Trash2 size={16}/></button></div></div></article>)}</div>}
        </section>
      </div>}
      {mode==="preview" && <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        <section><h2 className="font-display text-3xl">Fitting room</h2><p className="my-3 text-sm leading-relaxed text-[#62685d]">The local camera preview overlays an image of a top onto your body landmarks. It is not a generative virtual fitting or a size measurement.</p><label className={label}>Select a top<select className={field} value={selected} onChange={e=>{setSelected(e.target.value);setCamera(false);}}><option value="">Choose from wardrobe</option>{pieces.filter(p=>p.category==="top").map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          {!pieces.some(p=>p.category==="top")&&<button className={secondary+" mt-4"} onClick={()=>changeMode("closet")}>Add a top</button>}
          {top&&<PieceImage piece={top} className="mt-4 aspect-square w-40 border border-[#dcd9d0] bg-white object-contain"/>}
        </section>
        <section className="border border-[#dcd9d0] bg-white p-4 sm:p-6">
          {camera&&top?<><button className={secondary+" mb-4"} onClick={()=>setCamera(false)}>Close camera</button><LiveFittingRoom source={top.photo} title={top.name}/></>:<div className="flex min-h-64 flex-col items-center justify-center gap-4 bg-[#e8ede3] p-6 text-center"><Camera size={37} strokeWidth={1.3}/><h3 className="font-display text-2xl">Ready when you are.</h3><p className="max-w-sm text-sm text-[#62685d]">Camera permission is requested only when you start. The camera feed remains on your device; pose model files are downloaded separately.</p><button disabled={!top} className={primary} onClick={()=>setCamera(true)}>Start camera preview</button></div>}
        </section>
      </div>}
      {mode==="planner" && <div className="grid gap-8 lg:grid-cols-[310px_1fr]">
        <section className="space-y-5"><h2 className="font-display text-3xl">Ask ThreadIQ</h2><p className="text-sm text-[#62685d]">Create a practical outfit using your wardrobe and simple occasion/weather matching. No AI inference or paid provider required.</p><label className={label}>Occasion<select className={field} value={occasion} onChange={e=>{setOccasion(e.target.value as Occasion);setPlan(false);}}>{occasions.map(o=><option key={o}>{o}</option>)}</select></label><label className={label}>Weather<select className={field} value={weather} onChange={e=>{setWeather(e.target.value as Weather);setPlan(false);}}>{weatherTypes.map(w=><option key={w}>{w}</option>)}</select></label><button className={primary+" w-full"} onClick={()=>setPlan(true)}>Build my outfit <ArrowRight size={16}/></button></section>
        <section>{plan?<><h3 className="font-display mb-4 text-2xl">Your {occasion} outfit</h3><div className="grid grid-cols-2 gap-4 sm:grid-cols-3">{outfit.map(slot=><article className="border border-[#dcd9d0] bg-white p-3" key={slot.category}>{slot.piece?<PieceImage piece={slot.piece} className="aspect-square w-full bg-[#f1f1ea] object-contain"/>:<div className="grid aspect-square place-items-center bg-[#efeee8]"><Shirt size={28} className="text-[#83887e]"/></div>}<p className="mt-3 text-[10px] tracking-wider uppercase text-[#62685d]">{slot.category} · {slot.piece?"Owned":"Wardrobe gap"}</p><h4 className="mt-1 break-words text-sm font-semibold">{slot.piece?.name??slot.suggestion}</h4>{slot.piece&&!slot.matchedOccasion&&<p className="mt-1 text-xs text-[#62685d]">Closest available piece; check suitability.</p>}{slot.piece?.category==="top"&&<button className="mt-3 text-xs underline" onClick={()=>choose(slot.piece!)}>Preview this top</button>}</article>)}</div><p className="mt-5 text-xs text-[#62685d]">This is guidance, not a visual or physical fit assessment. Missing pieces are suggestions, not purchases.</p></>:<div className="border border-[#dcd9d0] p-12 text-center"><h3 className="font-display text-2xl">Make the most of your wardrobe.</h3><p className="mt-3 text-sm text-[#62685d]">Choose an occasion and weather to generate a complete outfit checklist.</p></div>}</section>
      </div>}
      <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-[#dcd9d0] pt-5 text-xs text-[#62685d]"><span>ThreadIQ · Local preview edition</span><Link href="/register" className="underline underline-offset-4">Create an account for server-backed tools</Link></footer>
    </div></main>;
}
