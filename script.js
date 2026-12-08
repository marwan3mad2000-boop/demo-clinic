/* الصور متخزنة كنص base64 في ملفات .b64 - بنحولها لصور وقت التحميل */
document.querySelectorAll('img[data-b64]').forEach(function (img) {
  fetch(img.dataset.b64).then(function (r) { return r.text(); }).then(function (txt) {
    img.src = 'data:image/webp;base64,' + txt.trim();
  }).catch(function () { });
});

/* ====== إعدادات ====== */
const WHATSAPP = "201015776031"; // بدّل الرقم برقم المركز
const INFO_MSG = "السلام عليكم، عايز أستفسر عن مواعيد مركز سند الطبي";

const ar = (n) => String(n).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);
const waUrl = (t) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(t)}`;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

$$(".wa-link").forEach((a) => {
  a.href = waUrl(INFO_MSG);
  a.target = "_blank";
  a.rel = "noopener";
});

/* هيدر */
const header = $("#header"), burger = $("#burger"), nav = $("#nav");
burger?.addEventListener("click", () => {
  const open = burger.getAttribute("aria-expanded") === "true";
  burger.setAttribute("aria-expanded", String(!open));
  nav.classList.toggle("is-open", !open);
});
$$("#nav a").forEach((a) => a.addEventListener("click", () => {
  nav.classList.remove("is-open");
  burger?.setAttribute("aria-expanded", "false");
}));
const onScroll = () => header?.classList.toggle("is-stuck", window.scrollY > 8);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

/* ====== المواعيد ====== */
const dateInput = $("#date");
const slotsBox = $("#slots");
const form = $("#bookForm");
const success = $("#bookSuccess");
const successText = $("#bookSuccessText");
const waLink = $("#bookWaLink");

const START = 10, END = 18; // من ١٠ ص لـ ٦ م
const iso = (d) => {
  const t = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return t.toISOString().slice(0, 10);
};
const today = new Date();
dateInput.min = iso(today);

const allSlots = [];
for (let h = START; h < END; h++) {
  for (const m of [0, 30]) {
    allSlots.push({ h, m, label: `${ar(h % 12 === 0 ? 12 : h % 12)}:${ar(String(m).padStart(2, "0"))} ${h < 12 ? "ص" : "م"}` });
  }
}

/* بعض المواعيد محجوزة بشكل ثابت في اليوم، عشان يبان إن النظام شغال */
function bookedSet(dateStr) {
  const day = Number(dateStr.slice(-2));
  return new Set(allSlots.filter((_, i) => (i + day) % 5 === 0).map((s) => s.label));
}


function freeSlots(dateStr) {
  const booked = bookedSet(dateStr);
  const now = new Date();
  const isToday = dateStr === iso(now);
  return allSlots.filter((s) => {
    const isPast = isToday && (s.h < now.getHours() || (s.h === now.getHours() && s.m <= now.getMinutes()));
    return !isPast && !booked.has(s.label);
  });
}

/* لو مفيش مواعيد فاضلة النهاردة، نفتح على بكرة */
function defaultDate() {
  const now = new Date();
  if (freeSlots(iso(now)).length) return iso(now);
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  return iso(t);
}

function renderSlots() {
  const dateStr = dateInput.value || iso(today);
  const booked = bookedSet(dateStr);
  const now = new Date();
  const isToday = dateStr === iso(now);

  slotsBox.innerHTML = allSlots
    .map((s) => {
      const isPast = isToday && (s.h < now.getHours() || (s.h === now.getHours() && s.m <= now.getMinutes()));
      const isBooked = booked.has(s.label);
      const disabled = isPast || isBooked;
      return `<label class="slot${isBooked ? " is-booked" : ""}${isPast ? " is-booked" : ""}">
        <input type="radio" name="slot" value="${s.label}" ${disabled ? "disabled" : ""}>
        ${s.label}
      </label>`;
    })
    .join("");

  if (!freeSlots(dateStr).length) {
    slotsBox.insertAdjacentHTML(
      "beforeend",
      '<p class="slots-empty">مفيش مواعيد فاضلة في اليوم ده. جرّب يوم تاني أو كلمنا على واتساب.</p>'
    );
  }
}

/* أقرب ميعاد متاح */
function updateNextSlot() {
  const booked = bookedSet(iso(today));
  const now = new Date();
  const next = allSlots.find((s) => !booked.has(s.label) && (s.h > now.getHours() || (s.h === now.getHours() && s.m > now.getMinutes())));
  const el = $("#nextSlot");
  if (el) el.textContent = next ? `النهاردة ${next.label}` : "بكرة الصبح";
}

dateInput.value = defaultDate();
renderSlots();
updateNextSlot();
dateInput.addEventListener("change", renderSlots);

/* ====== النموذج ====== */
const phoneOk = (v) => /^01[0125][0-9]{8}$/.test(v.replace(/[\s-]/g, ""));
function setErr(name, msg) {
  const box = form.querySelector(`[data-err-for="${name}"]`);
  if (box) box.textContent = msg || "";
  const field = form.querySelector(`[name="${name}"]`)?.closest(".field") || (name === "slot" ? form.querySelector('[data-err-for="slot"]')?.closest(".field") : null);
  field?.classList.toggle("has-err", Boolean(msg));
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  let ok = true;

  if (!data.date) { setErr("date", "اختار اليوم"); ok = false; } else setErr("date", "");
  if (!data.slot) { setErr("slot", "اختار ميعاد من المتاح"); ok = false; } else setErr("slot", "");
  if (!data.name || data.name.trim().length < 2) { setErr("name", "اكتب اسمك بالكامل"); ok = false; } else setErr("name", "");
  if (!phoneOk(data.phone || "")) { setErr("phone", "رقم الموبايل لازم ١١ رقم ويبدأ بـ 01"); ok = false; } else setErr("phone", "");
  if (!data.service) { setErr("service", "اختار نوع الزيارة"); ok = false; } else setErr("service", "");

  if (!ok) {
    form.querySelector(".has-err input:not([type=radio]), .has-err select")?.focus();
    return;
  }

  const pretty = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" })
    .format(new Date(data.date + "T12:00:00"));

  const msg =
    `حجز موعد في مركز سند الطبي\n` +
    `الاسم: ${data.name.trim()}\n` +
    `الموبايل: ${data.phone.trim()}\n` +
    `اليوم: ${pretty}\n` +
    `الميعاد: ${data.slot}\n` +
    `نوع الزيارة: ${data.service}` +
    (data.notes ? `\nملاحظات: ${data.notes.trim()}` : "");

  successText.textContent = `طلب حجز باسم ${data.name.trim()} يوم ${pretty} الساعة ${data.slot} (${data.service}). اضغط الزرار تحت وابعت الرسالة على واتساب، والاستقبال هيأكدلك الموعد.`;
  waLink.href = waUrl(msg);
  form.hidden = true;
  success.hidden = false;
  success.scrollIntoView({ behavior: "smooth", block: "center" });
  window.open(waUrl(msg), "_blank", "noopener");
});

$("#bookAgain")?.addEventListener("click", () => {
  form.reset();
  dateInput.min = iso(new Date());
  dateInput.value = defaultDate();
  renderSlots();
  form.hidden = false;
  success.hidden = true;
  form.scrollIntoView({ behavior: "smooth", block: "center" });
});

$("#year").textContent = ar(new Date().getFullYear());
