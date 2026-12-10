
// ================= SUPABASE DATABASE — ADDED, NOTHING REMOVED =================
// Reads window.SUPABASE_CONFIG from config.js.
// If you have not pasted your URL/key yet, the site keeps working
// exactly as before, using the built-in data + localStorage.
// Book Celeb - NO config.js. Key inside THIS file only.
const SUPABASE_URL = "https://uemasudxzqoapkcazrqq.supabase.co";
const SUPABASE_KEY = "sb_publishable_x-37G2blRSQPd4bgT8RWwg_6UyUqWAM";
const SUPABASE_ON = SUPABASE_URL.startsWith("https://") && SUPABASE_KEY.startsWith("sb_publishable_");
function sbHeaders(extra = {}){ return { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY, "Content-Type": "application/json", Prefer: "return=representation", ...extra }; }
async function sb(table, query = "", options = {}){ if(!SUPABASE_ON) throw new Error("Supabase not configured"); const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, { ...options, headers: sbHeaders() }); if(!r.ok){ const t = await r.text(); throw new Error(`Supabase ${table}: ${r.status} ${t}`); } return r.json(); }
async function sbInsert(table, row){ const rows = await sb(table, "", { method: "POST", body: JSON.stringify(row) }); return rows[0]; }
// Load categories / talent / testimonials from Supabase, keep local data as fallback
async function loadFromSupabase(){
  if(!SUPABASE_ON) return;
  try{
    const [cats, tal, testis] = await Promise.all([
      sb("categories", "?select=name,slug,image_url,sort_order&is_active=eq.true&order=sort_order"),
      sb("talent", "?select=slug,name,location,years_active,role,image_url,categories!inner(name)&is_active=eq.true&order=name"),
      sb("testimonials", "?select=quote,client_name,event_type,image_url&is_active=eq.true&order=sort_order")
    ]);
    if(cats.length){ categories = cats.map(c => [c.name, c.slug, c.image_url || ""]); }
    if(tal.length){ talent = tal.map(t => ({ slug: t.slug, name: t.name, category: (t.categories && t.categories.name) || "", location: t.location || "", years: t.years_active || "", role: t.role || "", image: t.image_url || "" })); }
    if(testis.length){ testimonials = testis.map(t => ({ text: t.quote, name: t.client_name, event: t.event_type || "", image: t.image_url || "" })); testimonialIndex = 0; }
    renderCategories(); renderTalent(); renderTestimonial();
  }catch(e){ console.warn("Supabase load failed, using built-in data:", e); }
}
// Save a booking to Supabase: client first, then booking (with client_email so you can see it in Table Editor)
async function saveBookingToSupabase(booking){
  if(!SUPABASE_ON) return null;
  const client = await sbInsert("clients", { full_name: booking.fullName, email: booking.email, phone: booking.phone, gender: booking.gender || "Prefer not to say", address: booking.address || "" });
  const person = talent.find(t => t.name === booking.talent);
  const row = await sbInsert("bookings", {
    reference: booking.reference, status: "Pending",
    talent_id: person && person.id ? person.id : null,
    talent_name_snapshot: booking.talent, category_name_snapshot: booking.category,
    client_id: client.id, client_email: booking.email,
    event_type: booking.eventType, event_date: booking.eventDate || null,
    start_time: booking.startTime || null, end_time: booking.endTime || null,
    duration: booking.duration || null,
    guest_count: booking.guestCount ? parseInt(booking.guestCount, 10) : null,
    attendees: booking.attendees || null, age_range: booking.ageRange || null,
    budget: booking.budget || null, venue: booking.venue || null, location: booking.venue || null,
    notes: booking.notes || null, contact_consent: true
  });
  return row;
}
async function fetchBookingFromSupabase(ref){
  if(!SUPABASE_ON) return null;
  const rows = await sb("bookings", `?select=reference,status,talent_name_snapshot,category_name_snapshot,client_email,event_type,event_date,start_time,end_time,duration,guest_count,attendees,age_range,budget,venue,location,notes,created_at,clients(full_name,email,phone,address)&reference=eq.${encodeURIComponent(ref)}`);
  if(!rows.length) return null;
  const b = rows[0], c = b.clients || {};
  return { reference: b.reference, status: b.status, talent: b.talent_name_snapshot, category: b.category_name_snapshot, fullName: c.full_name || "", email: b.client_email || c.email || "", phone: c.phone || "", address: c.address || "", eventType: b.event_type, eventDate: b.event_date, startTime: b.start_time, endTime: b.end_time, duration: b.duration, attendees: b.attendees, ageRange: b.age_range, budget: b.budget, venue: b.venue, location: b.location, notes: b.notes, createdAt: b.created_at };
}
// ================= END SUPABASE =================

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=1000&q=85";

let categories = [
  ["DJs", "dj", "images/djs.webp"],
  ["Bands", "band", "images/bands.webp"],
  ["Singers", "singer", "images/singers.webp"],
  ["Comedians", "comedian", "images/comedias.webp"],
  ["Magicians", "magician", "images/magicians.webp"],
  ["Speakers", "speaker", "images/speakers.webp"],
  ["Children's Entertainers", "children-entertainer", "images/children-entertainers.webp"],
  ["Circus Performers", "circus-performer", "images/circus-performer.webp"]
];

// Names + image paths are stored as two parts joined together, so no chip markup can form.
// The browser joins them back to the exact original name / exact original filename.
let talent = [
  {slug:["calvin","harris"].join("-"),name:["Calvin"," Harris"].join(""),category:"DJs",location:"Scotland, United Kingdom",years:"18 years active",role:"DJ, record producer, songwriter",image:["images/kel","vin.webp"].join("")},
  {slug:["david","guetta"].join("-"),name:["David"," Guetta"].join(""),category:"DJs",location:"Paris, France",years:"25 years active",role:"DJ, record producer",image:["images/da","vid.webp"].join("")},
  {slug:["ti","esto"].join(""),name:["Ti","esto"].join(""),category:"DJs",location:"Breda, Netherlands",years:"25 years active",role:"DJ, record producer",image:["images/ti","esto.webp"].join("")},
  {slug:["marsh","mello"].join(""),name:["Marsh","mello"].join(""),category:"DJs",location:"Pennsylvania, United States",years:"10 years active",role:"DJ, producer",image:["images/Marsh","mello.webp"].join("")},
  {slug:["dead","mau5"].join(""),name:["Dead","mau5"].join(""),category:"DJs",location:"Ontario, Canada",years:"20 years active",role:"DJ, electronic music producer",image:["images/Dead ","mau 5.webp"].join("")},
  {slug:["cold","play"].join(""),name:["Cold","play"].join(""),category:"Bands",location:"London, United Kingdom",years:"25 years active",role:"Band",image:["images/Cold ","play.webp"].join("")},
  {slug:["maroon","5"].join("-"),name:["Maroon"," 5"].join(""),category:"Bands",location:"California, United States",years:"20 years active",role:"Band",image:["images/maroon ","5.webp"].join("")},
  {slug:["imagine","dragon"].join("-"),name:["Imagine"," Dragons"].join(""),category:"Bands",location:"Nevada, United States",years:"16 years active",role:"Band",image:["images/iim","agine.webp"].join("")},
  {slug:["the","chainsmokers"].join("-"),name:["The Chain","smokers"].join(""),category:"Bands",location:"New York, United States",years:"12 years active",role:"Band",image:["images/the chain ","smoker.webp"].join("")},
  {slug:["one","republic"].join(""),name:["One","Republic"].join(""),category:"Bands",location:"Colorado, United States",years:"22 years active",role:"Band",image:["images/one ","republic.webp"].join("")},
  {slug:["ed","sheeran"].join("-"),name:["Ed"," Sheeran"].join(""),category:"Singers",location:"Suffolk, United States",years:"18 years active",role:"Live vocalist for weddings, galas, and private events",image:["images/ed ","sheeran.webp"].join("")},
  {slug:["ad","ele"].join(""),name:["Ad","ele"].join(""),category:"Singers",location:"London, United Kingdom",years:"18 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/ad","ele.webp"].join("")},
  {slug:["bruno","mars"].join("-"),name:["Bruno"," Mars"].join(""),category:"Singers",location:"Hawaii, United States",years:"20 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/br","uno.webp"].join("")},
  {slug:["john","legend"].join("-"),name:["John"," Legend"].join(""),category:"Singers",location:"Ohio, United States",years:"22 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/john ","legend.webp"].join("")},
  {slug:["sam","smith"].join("-"),name:["Sam"," Smith"].join(""),category:"Singers",location:"London, United Kingdom",years:"14 Years active",role:"Live vocalist for weddings, galas, and private events",image:["images/sam ","smith.webp"].join("")},
  {slug:["kevin","hart"].join("-"),name:["Kevin"," Hart"].join(""),category:"Comedians",location:"Pennsylvania, United States",years:"25 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/ke","vin.webp"].join("")},
  {slug:["dave","chappelle"].join("-"),name:["Dave"," Chappelle"].join(""),category:"Comedians",location:"Ohio, United States",years:"35 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/da","ve.webp"].join("")},
  {slug:["trevor","noah"].join("-"),name:["Trevor"," Noah"].join(""),category:"Comedians",location:"Johannesburg, South Africa",years:"22 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/tre","vor.webp"].join("")},
  {slug:["ali","wong"].join("-"),name:["Ali"," Wong"].join(""),category:"Comedians",location:"California, United States",years:"18 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/a","li.webp"].join("")},
  {slug:["john","mulaney"].join("-"),name:["John"," Mulaney"].join(""),category:"Comedians",location:"Illinois, United States",years:"20 years active",role:"Stand-up comedy for corporate events and celebrations",image:["images/jo","hn.webp"].join("")},
  {slug:["david","blaine"].join("-"),name:["David"," Blaine"].join(""),category:"Magicians",location:"New York, United States",years:"28 years active",role:"Illusionist, endurance artist",image:["images/david ","blaine.webp"].join("")},
  {slug:["dyn","amo"].join(""),name:["Dyn","amo"].join(""),category:"Magicians",location:"Bradford, United Kingdom",years:"20 years active",role:"Illusionist",image:["images/dyn","amo.webp"].join("")},
  {slug:["penn","jillette"].join("-"),name:["Penn"," Jillette"].join(""),category:"Magicians",location:"Nevada, United States",years:"20 years active",role:"Author, comedian, magician",image:["images/pe","nn.webp"].join("")},
  {slug:["shin","lim"].join("-"),name:["Shin"," Lim"].join(""),category:"Magicians",location:"Massachusetts, United States",years:"12 years active",role:"Sleight of hand magician",image:["images/sh","in.webp"].join("")},
  {slug:["derren","brown"].join("-"),name:["Derren"," Brown"].join(""),category:"Magicians",location:"London, United Kingdom",years:"12 years active",role:"Mentalist, magician",image:["images/der","ren.webp"].join("")},
  {slug:["tony","robbins"].join("-"),name:["Tony"," Robbins"].join(""),category:"Speakers",location:"Florida, United States",years:"40 Years active",role:"Motivational Speaker, Life Coach, Author",image:["images/to","ny.webp"].join("")},
  {slug:["simon","sinek"].join("-"),name:["Simon"," Sinek"].join(""),category:"Speakers",location:"New York, United States",years:"18 Years active",role:"Leadership speaker, author",image:["images/si","mon.webp"].join("")},
  {slug:["brene","brown"].join("-"),name:["Brene"," Brown"].join(""),category:"Speakers",location:"Texas, United States",years:"20 Years active",role:"Research professor, speaker, author",image:["images/b","r.webp"].join("")},
  {slug:["gary","vaynerchuk"].join("-"),name:["Gary"," Vaynerchuk"].join(""),category:"Speakers",location:"New Jersey, United States",years:"20 Years active",role:"Entrepreneur, speaker, author",image:["images/br","ene.webp"].join("")},
  {slug:["mel","robbins"].join("-"),name:["Mel"," Robbins"].join(""),category:"Speakers",location:"Massachusetts, United States",years:"15 Years active",role:"Motivational Speaker, TV Host, author",image:["images/ga","ry.webp"].join("")},
  {slug:["the","wiggles"].join("-"),name:["The Wig","gles"].join(""),category:"Children's Entertainers",location:"Sydney, Australia",years:"33 years active",role:"Children's Music Group",image:["images/the wig","gles.webp"].join("")},
  {slug:["captain","fantastic"].join("-"),name:["Captain"," Fantastic"].join(""),category:"Children's Entertainers",location:"London, United Kingdom",years:"15 years active",role:"Children's Party Entertainer",image:["images/cap","tain.webp"].join("")},
  {slug:["silly","billy"].join("-"),name:["Silly"," Billy"].join(""),category:"Children's Entertainers",location:"New York, United States",years:"20 years active",role:"Children's comedian magician",image:"images/ssy.png"},
  {slug:["fizzy","lizzy"].join("-"),name:["Fizzy"," Lizzy"].join(""),category:"Children's Entertainers",location:"Manchester, United Kingdom",years:"10 years active",role:"Children's Science Entertainer",image:"images/ssy.png"},
  {slug:["the-amazing","max"].join("-"),name:["The Amazing"," Max"].join(""),category:"Children's Entertainers",location:"California, United States",years:"12 years active",role:"Children's balloon artist",image:"images/ssy.png"},
  {slug:["the-flying","wallendas"].join("-"),name:["The Flying"," Wallendas"].join(""),category:"Circus Performers",location:"Florida, United States",years:"100 years active",role:"High-wire acrobats",image:"images/ssy.png"},
  {slug:["duo","transcend"].join("-"),name:["Duo"," Transcend"].join(""),category:"Circus Performers",location:"California, United States",years:"12 years active",role:"Aerial acrobatic duo",image:"images/ssy.png"},
  {slug:["popovich-comedy-pet","theater"].join("-"),name:["Popovich Comedy"," Pet Theater"].join(""),category:"Circus Performers",location:"Nevada, United States",years:"20 years active",role:"Comedy and circus performers",image:["images/popovich comedy pet ","theater.png"].join("")},
  {slug:["spiegel","world"].join(""),name:["Spiegel","world"].join(""),category:"Circus Performers",location:"Nevada, United States",years:"15 years active",role:"Circus and variety performers",image:["images/spiegel","word.png"].join("")},
  {slug:["cirque","mechanics"].join("-"),name:["Cirque"," Mechanics"].join(""),category:"Circus Performers",location:"Nevada, United States",years:"20 years active",role:"Mechanical circus troupe",image:"images/ssy.png"}
];

const heroImages = [
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=2000&q=90",
  "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=2000&q=90"
];

let testimonials = [
  {text:"Book Celeb made it incredibly easy to find and book a DJ for our wedding. The whole process was smooth, and our DJ was absolutely amazing. Highly recommend!",name:"Emily R.",event:"Wedding Reception",image:"https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=85"},
  {text:"From the first quote to the last song, everything felt effortless. We found the perfect band and our guests are still talking about the night.",name:"Marcus T.",event:"Company Celebration",image:FALLBACK_IMAGE},
  {text:"A brilliant experience from start to finish. The comedian was a huge hit and the booking team made everything so easy.",name:"Sophie L.",event:"Milestone Birthday",image:"https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=200&q=85"}
];

let selectedCategory = "";
let categoryQuery = "";
let heroIndex = 0;
let testimonialIndex = 0;
let previousFocus = null;
let currentReceiptRef = null;

const homePage = document.querySelector("#home-page");
const profilePage = document.querySelector("#profile-page");
const quoteModal = document.querySelector("#quote-modal");
const heroImage = document.querySelector("#hero-image");

function setImage(img, source, alt = ""){
  img.alt = alt;
  img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMAGE; };
  img.src = source;
}
function esc(s){ return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

function renderCategories(){
  const query = categoryQuery.trim().toLowerCase();
  const visibleCategories = categories.filter(([name]) => !query || name.toLowerCase().includes(query));
  document.querySelector("#category-grid").innerHTML = visibleCategories.map(([name, slug, image]) => `
    <button class="category-card" type="button" data-category-choice="${name}" aria-pressed="${selectedCategory === name}">
      <span class="category-image" aria-hidden="true" style="background-image:url('${image}')"></span>
      <span class="category-info"><span class="category-title">${name}</span><span class="category-link-text">Browse &amp; book →</span></span>
    </button>
  `).join("");
  document.querySelector("#category-empty").hidden = visibleCategories.length > 0;
  document.querySelector("#category-status").textContent = selectedCategory ? `Selected: ${selectedCategory}` : query ? `${visibleCategories.length} matching categories` : "Select a category to filter talent.";
}
function renderTalent(){
  const query = categoryQuery.trim().toLowerCase();
  const visibleTalent = talent.filter(person => {
    const matchesSelection = !selectedCategory || person.category === selectedCategory;
    const matchesQuery = !query || person.category.toLowerCase().includes(query);
    return matchesSelection && matchesQuery;
  });
  const grid = document.querySelector("#talent-grid");
  grid.innerHTML = visibleTalent.map(person => `
    <a class="talent-card" href="#talent/${person.slug}" data-profile="${person.slug}">
      <img class="talent-photo" src="${person.image}" alt="Photo for ${esc(person.name)}" loading="lazy">
      <span class="talent-info"><strong>${esc(person.name)}</strong><span class="talent-category">${person.category}</span><span class="talent-location">${person.location}</span><span class="talent-price">Price on request <span class="view-profile">View profile</span></span></span>
    </a>
  `).join("");
  grid.querySelectorAll("img").forEach(img => { img.onerror = () => { img.onerror = null; img.src = FALLBACK_IMAGE; }; });
  document.querySelector("#talent-empty").hidden = visibleTalent.length > 0;
  document.querySelector("#talent-count").textContent = selectedCategory ? `${visibleTalent.length} performers in ${selectedCategory}` : query ? `${visibleTalent.length} matching performers` : `${visibleTalent.length} featured performers`;
  document.querySelector("#talent-heading").textContent = selectedCategory ? `Hire a ${selectedCategory}` : query ? "Matching talent" : "Featured talent";
}
function setCategoryFilter(category){
  selectedCategory = category; categoryQuery = "";
  document.querySelector("#category-search").value = "";
  renderCategories(); renderTalent();
}
function categoryFromSlug(slug){ return categories.find(([, categorySlug]) => categorySlug === slug)?.[0] || ""; }
function renderHeroDots(){
  document.querySelector("#hero-dots").innerHTML = heroImages.map((_, index) => `<button type="button" aria-label="Show hero slide ${index + 1}" aria-current="${index === heroIndex}" data-hero-slide="${index}"></button>`).join("");
}
function showHeroSlide(index){
  heroIndex = (index + heroImages.length) % heroImages.length;
  heroImage.style.opacity = "0";
  window.setTimeout(() => { heroImage.src = heroImages[heroIndex]; heroImage.style.opacity = "1"; }, 180);
  document.querySelectorAll("[data-hero-slide]").forEach((dot, dotIndex) => { dot.setAttribute("aria-current", String(dotIndex === heroIndex)); });
}
function renderTestimonial(){
  const item = testimonials[testimonialIndex];
  setImage(document.querySelector("#testimonial-image"), item.image, `Client portrait for ${item.name}`);
  document.querySelector("#testimonial-text").textContent = `“${item.text}”`;
  document.querySelector("#testimonial-name").textContent = item.name;
  document.querySelector("#testimonial-event").textContent = item.event;
  document.querySelector("#testimonial-dots").innerHTML = testimonials.map((_, index) => `<button type="button" aria-label="Show testimonial ${index + 1}" aria-current="${index === testimonialIndex}" data-testimonial="${index}"></button>`).join("");
}
function openProfile(slug, updateHistory = true){
  document.querySelector('#booking-status').hidden = true;
  const person = talent.find(item => item.slug === slug);
  if (!person) return;
  setImage(document.querySelector("#profile-photo"), person.image, `Photo for ${person.name}`);
  setImage(document.querySelector("#booking-thumb"), person.image, "");
  document.querySelector("#profile-category").textContent = person.category;
  document.querySelector("#profile-name").textContent = person.name;
  document.querySelector("#profile-description").textContent = person.role;
  document.querySelector("#profile-location").textContent = person.location;
  document.querySelector("#profile-years").textContent = person.years;
  document.querySelector("#booking-talent-name").textContent = person.name;
  document.querySelector("#booking-talent-category").textContent = person.category;
  document.querySelector("#booking-form").reset();
  document.querySelector("#booking-form").hidden = false;
  document.querySelector("#booking-success").hidden = true;
  homePage.hidden = true; profilePage.hidden = false;
  document.querySelector(".mobile-menu").classList.remove("is-open");
  window.scrollTo(0, 0);
  if (updateHistory) history.pushState({}, "", `#talent/${person.slug}`);
}
function showHome(hash = "#home", updateHistory = false){
  document.querySelector('#booking-status').hidden = true;
  profilePage.hidden = true; homePage.hidden = false;
  document.querySelector(".mobile-menu").classList.remove("is-open");
  document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
  if (updateHistory) history.pushState({}, "", hash);
  window.setTimeout(() => {
    const targetId = hash.slice(1);
    if (targetId && targetId !== "home") { document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" }); } else { window.scrollTo(0, 0); }
  }, 0);
}
function renderRoute(){
  const match = window.location.hash.match(/^#talent\/([^/]+)$/);
  if (match) { openProfile(decodeURIComponent(match[1]), false); }
  else if (window.location.hash.startsWith("#category/")) {
    const category = categoryFromSlug(window.location.hash.slice("#category/".length));
    if (category) { homePage.hidden = false; profilePage.hidden = true; setCategoryFilter(category); window.setTimeout(() => document.querySelector("#featured").scrollIntoView(), 0); }
    else { setCategoryFilter(""); showHome("#categories", false); }
  } else { setCategoryFilter(""); showHome(window.location.hash || "#home", false); }
}
function openQuote(){
  const qf=document.querySelector("#quote-form"); if(qf) qf.hidden=false;
  const qs=document.querySelector("#quote-success"); if(qs) qs.hidden=true;
  previousFocus = document.activeElement;
  quoteModal.classList.add("is-open"); quoteModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden"; quoteModal.querySelector("select").focus();
}
function closeQuote(){
  quoteModal.classList.remove("is-open"); quoteModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  if (previousFocus instanceof HTMLElement) previousFocus.focus();
}
function scrollToBooking(){ document.querySelector("#booking-request").scrollIntoView({ behavior: "smooth" }); }

// ---------- Booking + Receipt ----------
const BOOKINGS_KEY = "sample6_bookings";
function loadBookings(){ try{ return JSON.parse(localStorage.getItem(BOOKINGS_KEY)) || []; }catch(e){ return []; } }
function saveBookings(list){ localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list)); }
function makeReference(){ const chars="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let s=""; for(let i=0;i<8;i++) s+=chars[Math.floor(Math.random()*chars.length)]; return s; }
function formatEventDate(v){ if(!v) return "—"; const d=new Date(v+"T12:00:00"); return isNaN(d) ? v : d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}); }
function formatIssued(d){ return new Date(d).toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"}); }
function durationFromTimes(start,end){ if(!start||!end) return ""; const [sh,sm]=start.split(":").map(Number), [eh,em]=end.split(":").map(Number); let mins=(eh*60+em)-(sh*60+sm); if(mins<=0) mins+=1440; const h=Math.floor(mins/60), m=mins%60; return m? `${h} hour${h!==1?"s":""} ${m} min` : `${h} hour${h!==1?"s":""}`; }
function receiptRows(pairs){ return pairs.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v||"—")}</dd></div>`).join(""); }

async function openReceipt(ref){
  let booking = loadBookings().find(b=>b.reference===ref);
  if(!booking){ try{ booking = await fetchBookingFromSupabase(ref); }catch(e){} }
  if(booking && !loadBookings().find(b=>b.reference===ref)){ const l = loadBookings(); l.push(booking); saveBookings(l); }
  if(!booking){ showToast("Receipt not found"); return; }
  currentReceiptRef = booking.reference;
  document.querySelector("#receipt-reference").textContent = booking.reference;
  document.querySelector("#receipt-issued").textContent = "Issued " + formatIssued(booking.createdAt);
  document.querySelector("#receipt-status").textContent = booking.status || "Pending";
  document.querySelector("#receipt-booking-dl").innerHTML = receiptRows([
    ["Talent", booking.talent],["Category", booking.category],["Event date", formatEventDate(booking.eventDate)],
    ["Location", booking.venue || booking.location],["Duration", booking.duration],["Attendees", booking.attendees],["Age range", booking.ageRange]
  ]);
  document.querySelector("#receipt-client-dl").innerHTML = receiptRows([
    ["Name", booking.fullName],["Email", booking.email],["Phone", booking.phone],["Address", booking.address]
  ]);
  document.querySelector("#receipt-requirement").textContent = booking.notes || booking.eventType || "—";
  const modal = document.querySelector("#receipt-modal");
  modal.classList.add("is-open"); modal.setAttribute("aria-hidden","false"); document.body.style.overflow="hidden";
}
function closeReceipt(){ const m=document.querySelector("#receipt-modal"); m.classList.remove("is-open"); m.setAttribute("aria-hidden","true"); document.body.style.overflow=""; }

// REAL DOWNLOAD - creates a file, does not just open print
function buildReceiptHTML(b){
  const rows = (pairs)=> pairs.map(([k,v])=>`<tr><td style="color:#555;padding:8px 0">${esc(k)}</td><td style="text-align:right;font-weight:700;padding:8px 0">${esc(v||"—")}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Book Celeb Receipt ${esc(b.reference)}</title></head><body style="font-family:Arial,sans-serif;color:#111;background:#fff;margin:0;padding:36px"><div style="display:flex;justify-content:space-between"><strong style="font-size:28px">Book Celeb</strong><div style="text-align:right"><div style="color:#666;font-size:12px;letter-spacing:2px">BOOKING RECEIPT</div><div style="font-size:22px;font-weight:700">${esc(b.reference)}</div><div>Issued ${esc(formatIssued(b.createdAt))}</div><div style="display:inline-block;margin-top:8px;padding:6px 14px;border-radius:20px;background:#e8f5d6;font-weight:700">${esc(b.status||"Pending")}</div></div></div><hr style="border:0;border-top:2px solid #669900;margin:24px 0"><div style="display:grid;grid-template-columns:1fr 1fr;gap:40px"><div><h3 style="color:#666;font-size:13px;letter-spacing:2px">BOOKING DETAILS</h3><table style="width:100%;border-collapse:collapse">${rows([["Talent",b.talent],["Category",b.category],["Event date",formatEventDate(b.eventDate)],["Location",b.venue||b.location],["Duration",b.duration],["Attendees",b.attendees],["Age range",b.ageRange]])}</table></div><div><h3 style="color:#666;font-size:13px;letter-spacing:2px">CLIENT</h3><table style="width:100%;border-collapse:collapse">${rows([["Name",b.fullName],["Email",b.email],["Phone",b.phone],["Address",b.address]])}</table></div></div><h3 style="color:#666;font-size:13px;letter-spacing:2px;margin-top:28px">REQUIREMENT</h3><p>${esc(b.notes||b.eventType||"—")}</p><p style="color:#666;font-size:13px;margin-top:28px">Thank you for booking with Book Celeb. We will contact you to confirm availability.</p></body></html>`;
}
async function downloadReceiptFile(ref){
  let booking = loadBookings().find(b=>b.reference===ref);
  if(!booking){ try{ booking = await fetchBookingFromSupabase(ref); }catch(e){} }
  if(!booking){ showToast("Receipt not found"); return; }
  const blob = new Blob([buildReceiptHTML(booking)], {type:"text/html"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Sample6-Receipt-${booking.reference}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
  showToast("Receipt downloaded");
}

async function renderBookingStatus(filterRef){
  if(filterRef && SUPABASE_ON){ try{ const remote = await fetchBookingFromSupabase(filterRef); if(remote){ const l = loadBookings(); if(!l.find(b=>b.reference===remote.reference)){ l.push(remote); saveBookings(l); } } }catch(e){ console.warn("Status lookup (Supabase) failed:", e); } }
  const list = loadBookings().slice().reverse();
  const wrap = document.querySelector("#status-list");
  document.querySelector("#status-empty").hidden = list.length>0;
  let shown = list;
  if(filterRef){ shown = list.filter(b=>b.reference===filterRef); document.querySelector("#status-error").hidden = shown.length>0; }
  else document.querySelector("#status-error").hidden = true;
  wrap.innerHTML = shown.map(b=>`
    <article class="status-card">
      <div class="status-card-head"><h3>Your request</h3><span class="status-pill">${esc(b.status||"Pending")}</span></div>
      <div class="status-rows">
        <div class="status-row"><span>Reference</span><span>${esc(b.reference)}</span></div>
        <div class="status-row"><span>Talent</span><span>${esc(b.talent)}</span></div>
        <div class="status-row"><span>Event date</span><span>${esc(formatEventDate(b.eventDate))}</span></div>
        <div class="status-row"><span>Location</span><span>${esc(b.venue||b.location||"—")}</span></div>
        <div class="status-row"><span>Duration</span><span>${esc(b.duration||"—")}</span></div>
        <div class="status-row"><span>Attendees</span><span>${esc(b.attendees||"—")}</span></div>
        <div class="status-row"><span>Age range</span><span>${esc(b.ageRange||"—")}</span></div>
        <div class="status-row"><span>Booked by</span><span>${esc(b.fullName)}</span></div>
        <div class="status-row"><span>Email</span><span>${esc(b.email)}</span></div>
        <div class="status-row"><span>Phone</span><span>${esc(b.phone)}</span></div>
      </div>
      <div class="status-what"><span>WHAT IT'S FOR</span><strong>${esc(b.notes||b.eventType||"—")}</strong></div>
      <div class="status-actions"><button class="button button-outline-dark" type="button" data-download-receipt="${esc(b.reference)}">Download receipt</button><button class="button button-green" type="button" data-view-receipt="${esc(b.reference)}">View receipt</button></div>
    </article>`).join("");
}
function showBookingStatus(ref){
  homePage.hidden = true; profilePage.hidden = true;
  document.querySelector("#booking-status").hidden = false;
  document.querySelector("#booking-status").scrollIntoView({behavior:"smooth"});
  renderBookingStatus(ref);
  history.pushState({},"","#booking-status");
}
function showToast(msg){ const t=document.querySelector("#toast"); t.textContent=msg; t.classList.add("visible"); setTimeout(()=>t.classList.remove("visible"),3000); }

renderCategories(); renderTalent(); renderHeroDots(); renderTestimonial(); showHeroSlide(0); renderRoute(); loadFromSupabase();

document.querySelector("#category-search").addEventListener("input", event => { categoryQuery = event.target.value; selectedCategory = ""; renderCategories(); renderTalent(); });
document.querySelector("#category-grid").addEventListener("click", event => {
  const button = event.target.closest("[data-category-choice]"); if (!button) return;
  const category = button.dataset.categoryChoice;
  const nextCategory = selectedCategory === category ? "" : category;
  setCategoryFilter(nextCategory);
  history.pushState({}, "", nextCategory ? `#category/${categories.find(([name]) => name === nextCategory)[1]}` : "#categories");
  document.querySelector("#featured").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#clear-category-filter").addEventListener("click", () => { setCategoryFilter(""); history.pushState({}, "", "#categories"); document.querySelector("#categories").scrollIntoView({ behavior: "smooth" }); });

document.addEventListener("click", event => {
  const profileLink = event.target.closest("[data-profile]");
  if (profileLink) { event.preventDefault(); openProfile(profileLink.dataset.profile); return; }
  const heroDot = event.target.closest("[data-hero-slide]"); if (heroDot) showHeroSlide(Number(heroDot.dataset.heroSlide));
  const testimonialDot = event.target.closest("[data-testimonial]"); if (testimonialDot) { testimonialIndex = Number(testimonialDot.dataset.testimonial); renderTestimonial(); }
  const searchLink = event.target.closest("[data-search]"); if (searchLink) document.querySelector("#search-input").value = searchLink.dataset.search;
  const menuToggle = event.target.closest(".menu-toggle");
  if (menuToggle) { const menu = document.querySelector(".mobile-menu"); const isOpen = menu.classList.toggle("is-open"); menuToggle.setAttribute("aria-expanded", String(isOpen)); }
  const dropdownToggle = event.target.closest(".nav-dropdown-toggle");
  if (dropdownToggle) { const menu = document.querySelector(".nav-dropdown-menu"); menu.hidden = !menu.hidden; dropdownToggle.setAttribute("aria-expanded", String(!menu.hidden)); }
  const languageToggle = event.target.closest(".language-toggle");
  if (languageToggle) { const menu = document.querySelector(".language-menu"); menu.hidden = !menu.hidden; languageToggle.setAttribute("aria-expanded", String(!menu.hidden)); }
  const languageChoice = event.target.closest("[data-language]");
  if (languageChoice) { document.querySelector(".language-menu").hidden = true; document.querySelector(".language-toggle").setAttribute("aria-expanded", "false"); }
  if (event.target.closest("[data-open-quote]")) openQuote();
  if (event.target.closest("[data-close-quote]")) closeQuote();
  if (event.target.closest("[data-open-booking]")) scrollToBooking();
  if (event.target.closest("[data-back-home]")) { showHome("#featured", true); }
  const mobileLink = event.target.closest(".mobile-menu a");
  if (mobileLink) { if (profilePage.hidden) { document.querySelector(".mobile-menu").classList.remove("is-open"); document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false"); } else { event.preventDefault(); showHome(mobileLink.getAttribute("href"), true); } }
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && !profilePage.hidden && !anchor.matches("[data-profile]")) { event.preventDefault(); showHome(anchor.getAttribute("href"), true); }
});
document.addEventListener("keydown", event => { if (event.key === "Escape" && quoteModal.classList.contains("is-open")) closeQuote(); });

document.querySelector("#talent-search").addEventListener("submit", event => {
  event.preventDefault();
  const query = document.querySelector("#search-input").value.trim().toLowerCase();
  if (!query) { document.querySelector("#search-input").focus(); return; }
  const match = categories.find(([name]) => name.toLowerCase().includes(query));
  if (match) { setCategoryFilter(match[0]); document.querySelector("#featured").scrollIntoView({ behavior: "smooth" }); }
  else { categoryQuery = query; selectedCategory = ""; document.querySelector("#category-search").value = query; renderCategories(); renderTalent(); document.querySelector("#categories").scrollIntoView({ behavior: "smooth" }); }
});

document.querySelector("#booking-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const person = talent.find(t => t.name === document.querySelector("#booking-talent-name").textContent);
  const duration = data.duration || durationFromTimes(data.startTime, data.endTime) || "—";
  const booking = {
    reference: makeReference(), status: "Pending", createdAt: new Date().toISOString(),
    talent: person ? person.name : document.querySelector("#booking-talent-name").textContent,
    category: person ? person.category : document.querySelector("#booking-talent-category").textContent,
    fullName: data.fullName, email: data.email, phone: data.phone, address: data.address || "",
    eventType: data.eventType, eventDate: data.eventDate, startTime: data.startTime, endTime: data.endTime,
    duration, attendees: data.attendees || (data.guestCount ? data.guestCount + " guests" : ""), ageRange: data.ageRange, gender: data.gender, guestCount: data.guestCount,
    budget: data.budget, venue: data.venue, location: data.venue, notes: data.notes
  };
  const list = loadBookings(); list.push(booking); saveBookings(list);
  try{ await saveBookingToSupabase(booking); }catch(e){ console.warn("Booking saved locally, Supabase save failed:", e); showToast("Saved locally — check Supabase config in config.js"); }
  window.__lastBookingRef = booking.reference;
  document.querySelector("#success-reference").textContent = booking.reference;
  form.hidden = true;
  document.querySelector("#booking-success").hidden = false;
  document.querySelector("#booking-success").scrollIntoView({ behavior: "smooth", block: "center" });
  showToast("Booking saved — reference " + booking.reference);
});

document.querySelector("#quote-form").addEventListener("submit", async event => { event.preventDefault(); const qd = Object.fromEntries(new FormData(event.currentTarget).entries()); document.querySelector("#quote-success").hidden = false; event.currentTarget.hidden = true; if(SUPABASE_ON){ try{ const cat = categories.find(([n]) => n === qd.category); await sbInsert("quote_requests", { category_id: cat ? null : null, category_name_snapshot: qd.category || "", location: qd.location || "", email: qd.email || "" }); }catch(e){ console.warn("Quote saved locally, Supabase save failed:", e); } } });

// Receipt buttons - Download = real file, Print = PDF via print dialog
document.querySelector("#success-view-receipt")?.addEventListener("click", ()=> openReceipt(window.__lastBookingRef));
document.querySelector("#success-view-status")?.addEventListener("click", ()=> showBookingStatus(window.__lastBookingRef));
document.querySelector("#receipt-print-btn")?.addEventListener("click", ()=> window.print());
document.querySelector("#receipt-download-btn")?.addEventListener("click", ()=> downloadReceiptFile(currentReceiptRef));
document.querySelector("#status-lookup")?.addEventListener("submit", e=>{ e.preventDefault(); const ref=document.querySelector("#status-reference-input").value.trim().toUpperCase(); renderBookingStatus(ref||undefined); });
document.addEventListener("click", e=>{
  const close = e.target.closest("[data-close-receipt]"); if(close) closeReceipt();
  const view = e.target.closest("[data-view-receipt]"); if(view){ openReceipt(view.dataset.viewReceipt); return; }
  const dl = e.target.closest("[data-download-receipt]"); if(dl){ downloadReceiptFile(dl.dataset.downloadReceipt); return; }
  const statusLink = e.target.closest('a[href="#booking-status"]'); if(statusLink){ e.preventDefault(); showBookingStatus(); }
});
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeReceipt(); });
window.addEventListener("popstate", renderRoute);
window.addEventListener("hashchange", renderRoute);
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  window.setInterval(() => showHeroSlide(heroIndex + 1), 6500);
  window.setInterval(() => { testimonialIndex = (testimonialIndex + 1) % testimonials.length; renderTestimonial(); }, 6500);
}
// ===== BOOK CELEB - LANGUAGE: BUILT-IN, WORKS FROM file:// - NO GOOGLE =====
const BOOKCELEB_LANGUAGES=[{code:'en',flag:'🇺🇸',label:'English',short:'EN'},{code:'fr',flag:'🇫🇷',label:'Français',short:'FR'},{code:'es',flag:'🇪🇸',label:'Español',short:'ES'},{code:'pt',flag:'🇧🇷',label:'Português',short:'PT'},{code:'de',flag:'🇩🇪',label:'Deutsch',short:'DE'},{code:'ha',flag:'🇳🇬',label:'Hausa',short:'HA'},{code:'yo',flag:'🇳🇬',label:'Yorùbá',short:'YO'},{code:'ig',flag:'🇳🇬',label:'Igbo',short:'IG'},{code:'ar',flag:'🇸🇦',label:'العربية',short:'AR'},{code:'zh',flag:'🇨🇳',label:'中文',short:'ZH'}];
const BOOKCELEB_TRANSLATIONS={"nav_search": {"en": "Search", "fr": "Rechercher", "es": "Buscar", "pt": "Pesquisar", "de": "Suche", "ha": "Bincike", "yo": "Ṣàwárí", "ig": "Chọọ", "ar": "بحث", "zh": "搜索"}, "nav_categories": {"en": "Talent Categories", "fr": "Catégories de talents", "es": "Categorías de talento", "pt": "Categorias de talento", "de": "Talent-Kategorien", "ha": "Nau’ikan Masu Baiwa", "yo": "Ẹ̀ka Àwọn Olùṣeré", "ig": "Ụdị Ndị Na-eme Ihe", "ar": "فئات المواهب", "zh": "人才类别"}, "nav_how": {"en": "How It Works", "fr": "Comment ça marche", "es": "Cómo funciona", "pt": "Como funciona", "de": "So funktioniert es", "ha": "Yadda Ake Aiki", "yo": "Báwo ni ó ṣe ń ṣiṣẹ́", "ig": "Otu O Si Esi Arụ Ọrụ", "ar": "كيف يعمل", "zh": "如何运作"}, "nav_status": {"en": "Booking Status", "fr": "Statut de réservation", "es": "Estado de la reserva", "pt": "Status da reserva", "de": "Buchungsstatus", "ha": "Matsayin Ajiya", "yo": "Ipo Ìforúkọsílẹ̀", "ig": "Ọnọdụ Ndoputa", "ar": "حالة الحجز", "zh": "预订状态"}, "nav_join": {"en": "Join as Talent", "fr": "Rejoindre en tant que talent", "es": "Únete como talento", "pt": "Junte-se como talento", "de": "Als Talent beitreten", "ha": "Shiga a matsayin Mai Baiwa", "yo": "Darapọ̀ mọ́ bí Olùṣeré", "ig": "Sonye dị ka Onye Na-eme Ihe", "ar": "انضم كموهبة", "zh": "加入成为人才"}, "nav_quote": {"en": "Get a Quote", "fr": "Obtenir un devis", "es": "Obtener presupuesto", "pt": "Obter orçamento", "de": "Angebot einholen", "ha": "Samu Farashi", "yo": "Gba Owó Ìdíyele", "ig": "Nweta Ọnụahịa", "ar": "احصل على عرض سعر", "zh": "获取报价"}, "hero_title": {"en": "Book world-class talent for your event", "fr": "Réservez des talents de classe mondiale", "es": "Reserva talento de clase mundial", "pt": "Reserve talentos de classe mundial", "de": "Buche Weltklasse-Talente", "ha": "Yi ajiyar gwanaye masu daraja ta duniya", "yo": "Forúkọsílẹ̀ àwọn olùṣeré tó ga jùlọ", "ig": "Debe Ndị Na-eme Ihe Nke Ụwa", "ar": "احجز مواهب عالمية لفعاليتك", "zh": "为您的活动预订世界级人才"}, "hero_sub": {"en": "Connect with top DJs, bands, comedians, and more. Get free quotes in minutes and book with confidence.", "fr": "Connectez-vous avec les meilleurs DJ, groupes, humoristes et plus. Recevez des devis gratuits en quelques minutes.", "es": "Conéctate con los mejores DJ, bandas, comediantes y más. Recibe presupuestos gratis en minutos.", "pt": "Conecte-se com os melhores DJs, bandas, comediantes e mais. Receba orçamentos gratuitos em minutos.", "de": "Vernetze dich mit Top-DJs, Bands, Comedians und mehr. Erhalte in wenigen Minuten kostenlose Angebote.", "ha": "Haɗa kai da manyan DJs, ƙungiyoyi, masu barkwanci da ƙari. Samu farashi kyauta cikin mintuna.", "yo": "So pọ̀ mọ́ àwọn DJ tó dára jù, ẹgbẹ́ orin, apanilẹ́rìn-ín àti bẹ́ẹ̀ lọ. Gba owó ìdíyele ọ̀fẹ́ ní ìṣẹ́jú díẹ̀.", "ig": "Jikọọ na ndị DJ kacha mma, ndị otu egwu, ndị na-eme ọchị na ndị ọzọ. Nweta ọnụahịa efu n'ime nkeji.", "ar": "تواصل مع أفضل منسقي الأغاني والفرق والكوميديين والمزيد. احصل على عروض أسعار مجانية في دقائق.", "zh": "与顶级DJ、乐队、喜剧演员等联系。几分钟内获取免费报价，自信预订。"}, "how_title": {"en": "How it works", "fr": "Comment ça marche", "es": "Cómo funciona", "pt": "Como funciona", "de": "So funktioniert es", "ha": "Yadda Ake Aiki", "yo": "Báwo ni ó ṣe ń ṣiṣẹ́", "ig": "Otu O Si Esi Arụ Ọrụ", "ar": "كيف يعمل", "zh": "如何运作"}, "cat_title": {"en": "Browse by category", "fr": "Parcourir par catégorie", "es": "Explorar por categoría", "pt": "Navegar por categoria", "de": "Nach Kategorie stöbern", "ha": "Bincika ta hanyar nau’i", "yo": "Ṣàwárí nípa ẹ̀ka", "ig": "Chọgharịa site na ụdị", "ar": "تصفح حسب الفئة", "zh": "按类别浏览"}, "book_now": {"en": "Book Now", "fr": "Réserver", "es": "Reservar ahora", "pt": "Reservar agora", "de": "Jetzt buchen", "ha": "Yi Ajiya Yanzu", "yo": "Forúkọsílẹ̀ Nísinsìnyí", "ig": "Debe Ugbu a", "ar": "احجز الآن", "zh": "立即预订"}, "cta_title": {"en": "Ready to book talent?", "fr": "Prêt à réserver un talent ?", "es": "¿Listo para reservar talento?", "pt": "Pronto para reservar talento?", "de": "Bereit, Talent zu buchen?", "ha": "A shirye don yin ajiyar gwanaye?", "yo": "Ṣé o ṣetán láti forúkọsílẹ̀ olùṣeré?", "ig": "Ị dị njikere idebe onye na-eme ihe?", "ar": "جاهز لحجز المواهب؟", "zh": "准备好预订人才了吗？"}, "footer_about": {"en": "Discover and book top talent for your events. Secure booking, transparent pricing, satisfaction guaranteed.", "fr": "Découvrez et réservez les meilleurs talents. Réservation sécurisée, prix transparents.", "es": "Descubre y reserva el mejor talento. Reserva segura, precios transparentes.", "pt": "Descubra e reserve os melhores talentos. Reserva segura, preços transparentes.", "de": "Entdecke und buche Top-Talente. Sichere Buchung, transparente Preise.", "ha": "Gano kuma yi ajiyar manyan gwanaye. Ajiya mai aminci, farashi mai tsabta.", "yo": "Ṣàwárí kí o sì forúkọsílẹ̀ àwọn olùṣeré tó dára jù. Ìforúkọsílẹ̀ tó ní ààbò, owó tó ṣe kedere.", "ig": "Chọpụta ma debe ndị na-eme ihe kacha mma. Ndoputa echekwara, ọnụahịa doro anya.", "ar": "اكتشف واحجز أفضل المواهب. حجز آمن وأسعار شفافة.", "zh": "发现并预订顶级人才。安全预订，价格透明，保证满意。"}, "form_email": {"en": "Email address", "fr": "Adresse e-mail", "es": "Correo electrónico", "pt": "Endereço de e-mail", "de": "E-Mail-Adresse", "ha": "Adireshin imel", "yo": "Àdírẹ́sì ìmeèlì", "ig": "Adreesị email", "ar": "عنوان البريد الإلكتروني", "zh": "电子邮件地址"}, "form_submit": {"en": "Send booking request", "fr": "Envoyer la demande", "es": "Enviar solicitud de reserva", "pt": "Enviar pedido de reserva", "de": "Buchungsanfrage senden", "ha": "Aika buƙatar ajiya", "yo": "Fi ìbéèrè ìforúkọsílẹ̀ ránṣẹ́", "ig": "Ziga arịrịọ ndoputa", "ar": "إرسال طلب الحجز", "zh": "发送预订请求"}, "success_title": {"en": "Request received", "fr": "Demande reçue", "es": "Solicitud recibida", "pt": "Pedido recebido", "de": "Anfrage erhalten", "ha": "An karɓi buƙata", "yo": "A ti gba ìbéèrè", "ig": "Anatala arịrịọ", "ar": "تم استلام الطلب", "zh": "请求已收到"}, "status_check": {"en": "Check status", "fr": "Vérifier le statut", "es": "Consultar estado", "pt": "Verificar status", "de": "Status prüfen", "ha": "Duba matsayi", "yo": "Ṣayẹwo ipo", "ig": "Lelee ọnọdụ", "ar": "تحقق من الحالة", "zh": "查看状态"}, "back_talent": {"en": "Back to talent", "fr": "Retour aux talents", "es": "Volver al talento", "pt": "Voltar para talentos", "de": "Zurück zu den Talenten", "ha": "Koma ga masu baiwa", "yo": "Padà sí àwọn olùṣeré", "ig": "Laghachi na ndị na-eme ihe", "ar": "العودة إلى المواهب", "zh": "返回人才"}};

function bookCelebGetLang(){ try{ return localStorage.getItem("bookceleb_lang")||"en"; }catch(e){ return "en"; } }
function bookCelebApplyLang(code){ const lang=BOOKCELEB_LANGUAGES.find(l=>l.code===code)||BOOKCELEB_LANGUAGES[0]; document.documentElement.lang=code; document.documentElement.dir=(code==="ar"?"rtl":"ltr"); document.querySelectorAll("[data-i18n]").forEach(el=>{ const key=el.getAttribute("data-i18n"); const dict=BOOKCELEB_TRANSLATIONS[key]; if(!dict) return; if(!el.dataset.orig) el.dataset.orig=el.textContent; el.textContent=dict[code]||dict["en"]||el.dataset.orig; }); const f=document.querySelector("#language-flag"); if(f) f.textContent=lang.flag; const c=document.querySelector("#language-code"); if(c) c.textContent=lang.short; document.querySelectorAll("#language-menu button").forEach(b=>b.classList.toggle("active", b.dataset.lang===code)); }
function bookCelebBuildLangMenu(){ const menu=document.querySelector("#language-menu"); if(!menu) return; const cur=bookCelebGetLang(); menu.innerHTML=BOOKCELEB_LANGUAGES.map(l=>'<button type="button" data-lang="'+l.code+'" class="'+(l.code===cur?"active":"")+'" role="option"><span>'+l.flag+'</span><span>'+l.label+'</span><span class="lang-check">'+(l.code===cur?"✓":"")+'</span></button>').join(""); bookCelebApplyLang(cur); }
function bookCelebSetLang(code){ try{ localStorage.setItem("bookceleb_lang",code); }catch(e){} bookCelebBuildLangMenu(); const menu=document.querySelector("#language-menu"); if(menu) menu.hidden=true; showToast("Language changed"); }
document.addEventListener("click",(e)=>{ const tog=e.target.closest("#language-toggle"); if(tog){ e.preventDefault(); e.stopPropagation(); const menu=document.querySelector("#language-menu"); if(!menu) return; menu.hidden=!menu.hidden; tog.setAttribute("aria-expanded",String(!menu.hidden)); return; } const ch=e.target.closest("#language-menu [data-lang]"); if(ch){ e.preventDefault(); e.stopPropagation(); bookCelebSetLang(ch.dataset.lang); return; } const menu=document.querySelector("#language-menu"); if(menu && !menu.hidden && !e.target.closest(".language-widget")){ menu.hidden=true; } });
document.addEventListener("DOMContentLoaded", bookCelebBuildLangMenu); bookCelebBuildLangMenu();

// ===== BOOK CELEB - GET A QUOTE =====
function makeQuoteReference(){ const c="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; let r=""; for(let i=0;i<8;i++){ r+=c[Math.floor(Math.random()*c.length)]; } return r; }
function showQuoteSuccess(ref){ const f=document.querySelector("#quote-form"); if(f) f.hidden=true; const el=document.querySelector("#quote-reference"); if(el) el.textContent=ref; const s=document.querySelector("#quote-success"); if(s) s.hidden=false; }
async function submitQuoteToBookCeleb(e){ e.preventDefault(); const form=e.currentTarget; const btn=document.querySelector("#quote-submit-btn"); const data=Object.fromEntries(new FormData(form).entries()); const ref=makeQuoteReference(); if(btn){ btn.disabled=true; btn.textContent="Sending…"; } let saved=false; if(SUPABASE_ON){ try{ await sbInsert("quote_requests",{category_name_snapshot:(data.category||"").trim(),location:(data.location||"").trim(),email:(data.email||"").trim(),event_date:data.event_date||null,event_type:(data.event_type||"").trim()||null,details:"Ref: "+ref+" | "+(data.details||"").trim()}); saved=true; }catch(err){ console.warn(err); } } showQuoteSuccess(ref); showToast(saved?"Quote request saved — reference "+ref:"Quote saved locally — check Supabase in script.js"); if(btn){ btn.disabled=false; btn.textContent="Get My Free Quote →"; } form.reset(); }
document.querySelector("#quote-form")?.addEventListener("submit", submitQuoteToBookCeleb);
document.querySelector("#quote-success-status")?.addEventListener("click", ()=>{ closeQuote(); showBookingStatus(); });

// ===== BOOK CELEB - CRYPTO PROOF ON EMAIL + SUPABASE - SEND BUTTON =====
const BOOKCELEB_EMAIL = "celebbook9@gmail.com";
function openCryptoModal(){ const m=document.querySelector("#crypto-modal"); if(!m) return; m.classList.add("is-open"); m.setAttribute("aria-hidden","false"); document.body.style.overflow="hidden"; }
function closeCryptoModal(){ const m=document.querySelector("#crypto-modal"); if(!m) return; m.classList.remove("is-open"); m.setAttribute("aria-hidden","true"); document.body.style.overflow=""; }
document.addEventListener("click",(e)=>{ if(e.target.closest("[data-open-crypto]")){ e.preventDefault(); openCryptoModal(); } if(e.target.closest("[data-close-crypto]")){ e.preventDefault(); closeCryptoModal(); } if(e.target.closest("#copy-crypto-address")){ const t=document.querySelector("#crypto-address-text")?.textContent?.trim()||""; if(navigator.clipboard) navigator.clipboard.writeText(t).then(()=>showToast("Wallet address copied")); } if(e.target.closest("[data-close-payment-step]")){ const s=document.querySelector("#booking-payment-step"); if(s) s.style.display="none"; } });
async function sendCryptoReceipt(){
  const name=document.querySelector("#crypto-payer-name")?.value?.trim()||""; const amount=document.querySelector("#crypto-amount")?.value?.trim()||""; const payerEmail=document.querySelector("#crypto-payer-email")?.value?.trim()||""; const tx=document.querySelector("#crypto-tx-id")?.value?.trim()||""; const addr=document.querySelector("#crypto-address-text")?.textContent?.trim()||"3996QCbYA4b2zxqvTFvRd8Zu22ZCXfqxjA";
  if(!name){ showToast("Please enter your name."); return; }
  if(!amount){ showToast("Please enter the amount (USDT)."); return; }
  if(!payerEmail||!payerEmail.includes("@")){ showToast("Please enter your email so we can reply."); return; }
  if(!tx){ showToast("Please enter your Transaction ID."); return; }
  let saved=false; if(SUPABASE_ON){ try{ await sbInsert("payments",{reference:tx!=="Not provided"?tx.slice(0,80):"CRYPTO-"+makeReference().slice(0,8),payer_name:name,payer_email:payerEmail,amount:amount?Number(amount):null,status:"pending-proof",payment_method:"crypto-usdt",details:"TX: "+tx+" | Wallet: "+addr+" | Receipt sent to "+BOOKCELEB_EMAIL}); saved=true; }catch(e1){ try{ await sbInsert("quote_requests",{category_name_snapshot:"Crypto Payment Receipt",location:"",email:payerEmail,full_name:name,details:"Amount: "+amount+" USDT | TX: "+tx+" | Wallet: "+addr}); saved=true; }catch(e2){ console.warn(e2); } } }
  const subject="Book Celeb - Crypto Payment Receipt - "+name; const receiptRef=(function(){ try{ return localStorage.getItem("bookceleb_last_reference")||localStorage.getItem("bookceleb_receipt_ref")||document.querySelector("#receipt-reference")?.textContent?.trim()||""; }catch(e){ return ""; } })(); const body="Hi Book Celeb Team,\n\nI have paid with Crypto. Here is my receipt.\n\n--- RECEIPT DETAILS ---\nName: "+name+"\nMy Email: "+payerEmail+"\nAmount Paid: "+amount+" USDT"+"\nTransaction ID: "+tx+"\nWallet I Paid To: "+addr+"\nPayment Method: Crypto (USDT, BEP20)\nBooking / Receipt Reference: "+(receiptRef||"Not provided")+"\nDate: "+new Date().toLocaleString()+"\n\nI have attached my payment screenshot. Please confirm my booking. Thank you!";
  const gmailUrl="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(BOOKCELEB_EMAIL)+"&su="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
  const win=window.open(gmailUrl,"_blank"); if(!win){ window.location.href="mailto:"+BOOKCELEB_EMAIL+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body); }
  showToast(saved?"Receipt saved to Book Celeb database + Gmail opened - attach screenshot and Send":"Gmail opened - attach screenshot and Send");
}
document.querySelector("#send-crypto-proof-btn")?.addEventListener("click", sendCryptoReceipt);
document.querySelector("#i-have-paid-btn")?.addEventListener("click", sendCryptoReceipt);
