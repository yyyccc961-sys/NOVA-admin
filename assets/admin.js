(() => {
  const cfg = window.NOVA_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const tables = {
    services: ["الخدمات", "محتوى الخدمات المعروض في الموقع"],
    projects: ["المشاريع", "معرض الأعمال والمشاريع"],
    testimonials: ["آراء العملاء", "تقييمات وآراء العملاء"],
    team_members: ["فريق العمل", "أعضاء الفريق ومعلوماتهم"],
    statistics: ["الإحصائيات", "الأرقام والإحصائيات المعروضة"],
    contact_messages: ["رسائل التواصل", "الرسائل الواردة من نموذج التواصل"],
    site_settings: ["إعدادات الموقع", "إعدادات ونصوص الموقع"]
  };
  let supabase = null, currentTable = "services", records = [], editingId = null;

  function showAlert(message) { $("alert").textContent = message; $("alert").hidden = false; }
  function clearAlert() { $("alert").hidden = true; }
  function safe(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function preview(obj) { return safe(JSON.stringify(obj)); }

  async function initialize() {
    if (!window.supabase || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || cfg.SUPABASE_ANON_KEY.includes("PASTE_")) {
      $("loginStatus").textContent = "أكمل بيانات Supabase داخل assets/config.js أولاً.";
      $("loginForm").querySelector("button").disabled = true;
      return;
    }
    supabase = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  }

  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    $("loginStatus").textContent = "جارٍ التحقق...";
    const pin = $("pin").value;
    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        const { error } = await supabase.auth.signInAnonymously();
        if (error) throw error;
      }
      const { data, error } = await supabase.functions.invoke("nova-admin-login", { body: { pin } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || "فشل تسجيل الدخول");
      $("pin").value = "";
      enterApp();
    } catch (err) {
      console.error(err);
      $("loginStatus").textContent = "تعذر تسجيل الدخول: " + (err.message || "تحقق من الرمز وإعدادات الدالة");
    }
  });

  function enterApp() {
    $("loginScreen").hidden = true;
    $("app").hidden = false;
    loadOverview();
    selectPage("overview");
  }
  $("logoutBtn").addEventListener("click", async () => {
    await supabase.auth.signOut();
    $("app").hidden = true; $("loginScreen").hidden = false;
    $("loginStatus").textContent = "تم تسجيل الخروج.";
  });

  function selectPage(page) {
    clearAlert();
    document.querySelectorAll(".nav").forEach(b => b.classList.toggle("active", b.dataset.page === page));
    $("overviewPage").hidden = page !== "overview";
    $("dataPage").hidden = page === "overview";
    if (page === "overview") $("pageTitle").textContent = "نظرة عامة";
    else {
      currentTable = page;
      $("pageTitle").textContent = tables[page]?.[0] || page;
      $("tableHeading").textContent = tables[page]?.[0] || page;
      $("tableHint").textContent = tables[page]?.[1] || "";
      loadRecords();
    }
  }
  document.querySelectorAll(".nav").forEach(b => b.addEventListener("click", () => selectPage(b.dataset.page)));

  async function loadOverview() {
    const counts = await Promise.all(Object.keys(tables).map(async table => {
      const { count, error } = await supabase.from(table).select("*", {count:"exact",head:true});
      return { table, count: error ? "—" : (count ?? 0) };
    }));
    $("statsGrid").innerHTML = counts.slice(0,4).map(x => `<div class="stat-card"><span>${tables[x.table][0]}</span><strong>${x.count}</strong></div>`).join("");
    $("quickGrid").innerHTML = Object.entries(tables).map(([key, info]) => `<button class="quick-card" data-go="${key}"><b>${info[0]}</b><small>فتح وإدارة السجلات ←</small></button>`).join("");
    document.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => selectPage(b.dataset.go)));
  }

  async function loadRecords() {
    $("recordsBody").innerHTML = '<tr><td colspan="4">جارٍ تحميل البيانات...</td></tr>';
    const { data, error } = await supabase.from(currentTable).select("*").limit(250);
    if (error) {
      $("recordsBody").innerHTML = '<tr><td colspan="4">تعذر تحميل السجلات.</td></tr>';
      showAlert(error.message + " — تحقق من سياسات RLS وأسماء الجداول.");
      records = []; return;
    }
    records = data || [];
    renderRecords();
  }
  function renderRecords() {
    const q = $("searchInput").value.trim().toLowerCase();
    const filtered = records.filter(row => JSON.stringify(row).toLowerCase().includes(q));
    if (!filtered.length) {
      $("recordsBody").innerHTML = '<tr><td colspan="4">لا توجد سجلات لعرضها.</td></tr>'; return;
    }
    $("recordsBody").innerHTML = filtered.map((row, index) => {
      const id = row.id ?? row.user_id ?? index;
      const updated = row.updated_at || row.created_at || row.createdAt || "—";
      return `<tr><td>${safe(id)}</td><td><div class="preview" title="${preview(row)}">${preview(row)}</div></td><td>${safe(updated)}</td><td><div class="row-actions"><button data-edit="${index}">تعديل</button><button class="delete" data-delete="${index}">حذف</button></div></td></tr>`;
    }).join("");
    document.querySelectorAll("[data-edit]").forEach(b => b.addEventListener("click", () => openEditor(filtered[Number(b.dataset.edit)])));
    document.querySelectorAll("[data-delete]").forEach(b => b.addEventListener("click", () => deleteRecord(filtered[Number(b.dataset.delete)])));
  }
  $("searchInput").addEventListener("input", renderRecords);
  $("addBtn").addEventListener("click", () => openEditor({}));
  function openEditor(row) {
    editingId = row.id ?? row.user_id ?? null;
    $("modalTitle").textContent = editingId ? "تعديل سجل" : "إضافة سجل جديد";
    const copy = {...row};
    if (!editingId) delete copy.id;
    $("jsonEditor").value = JSON.stringify(copy, null, 2);
    $("editorStatus").textContent = "";
    $("editorModal").hidden = false;
  }
  function closeEditor() { $("editorModal").hidden = true; }
  $("closeModal").addEventListener("click", closeEditor);
  $("cancelModal").addEventListener("click", closeEditor);
  $("saveRecord").addEventListener("click", async () => {
    let value;
    try { value = JSON.parse($("jsonEditor").value); }
    catch { $("editorStatus").textContent = "صيغة JSON غير صحيحة."; return; }
    if (!value || Array.isArray(value) || typeof value !== "object") {
      $("editorStatus").textContent = "أدخل كائناً بصيغة JSON."; return;
    }
    delete value.id;
    $("editorStatus").textContent = "جارٍ الحفظ...";
    const result = editingId
      ? await supabase.from(currentTable).update(value).eq("id", editingId)
      : await supabase.from(currentTable).insert(value);
    if (result.error) { $("editorStatus").textContent = "فشل الحفظ: " + result.error.message; return; }
    closeEditor(); await loadRecords(); await loadOverview();
  });
  async function deleteRecord(row) {
    const id = row.id;
    if (!id) { showAlert("هذا السجل لا يحتوي على عمود id؛ لا يمكن حذفه من الواجهة العامة."); return; }
    if (!confirm("متأكد من حذف هذا السجل؟")) return;
    const { error } = await supabase.from(currentTable).delete().eq("id", id);
    if (error) showAlert("تعذر الحذف: " + error.message);
    else { await loadRecords(); await loadOverview(); }
  }
  $("refreshBtn").addEventListener("click", () => currentTable === "overview" ? loadOverview() : (loadRecords(), loadOverview()));
  initialize();
})();