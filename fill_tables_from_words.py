# fill_tables_gui.py
# EXE üretimi: py -m pip install python-docx pyinstaller
# Derleme:     py -m PyInstaller --onefile --noconsole fill_tables_gui.py
import sys
import os
import threading
import traceback
from typing import Any, List, Tuple
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_ALIGN_VERTICAL
import tkinter as tk
from tkinter import scrolledtext
from tkinter import messagebox

# ---------- Mantık ----------
def parse_pairs(raw: str) -> List[Tuple[str, str]]:
    pairs: List[Tuple[str, str]] = []
    chunks = [c.strip() for c in raw.split(";") if c.strip()]
    for ch in chunks:
        if "," in ch:
            word, sentence = ch.split(",", 1)
            word = word.strip()
            sentence = sentence.strip()
            if word:
                pairs.append((word, sentence))
        else:
            word = ch.strip()
            if word:
                pairs.append((word, ""))
    return pairs

def load_text_pairs(txt_path: str) -> List[Tuple[str, str]]:
    encodings = ("utf-8", "utf-8-sig")
    last_err = None
    for enc in encodings:
        try:
            with open(txt_path, "r", encoding=enc) as f:
                return parse_pairs(f.read())
        except Exception as e:
            last_err = e
    raise last_err

def write_pairs(txt_path: str, pairs: List[Tuple[str, str]]) -> None:
    """Listeyi normalize biçimde dosyaya yazar: kelime,cümle; satırları."""
    with open(txt_path, "w", encoding="utf-8") as f:
        for w, s in pairs:
            if s:
                f.write(f"{w},{s};\n")
            else:
                f.write(f"{w},;\n")

def fill_docx_tables(
    docx_path: str,
    pairs,
    overwrite: bool = False,
    out_path: str = None,
    direction: str = "front",
    lang_suffix: str = ""
):
    doc = Document(docx_path)
    placed = 0
    total_cells = 0

    def set_cell_centered(cell, word: str, sentence: str | None):
        cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        cell.text = ""
        p = cell.paragraphs[0] if cell.paragraphs else cell.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(word)
        if sentence and sentence.strip():
            run.add_break()
            run.add_break()
            p.add_run(sentence.strip())

    def iter_rows(table, direction: str):
        rows = list(table.rows)
        if direction == "back":
            rows = list(reversed(rows))
        for r in rows:
            yield r

    for table in doc.tables:
        for row in iter_rows(table, direction):
            for cell in row.cells:
                total_cells += 1
                if placed >= len(pairs):
                    continue
                current = (cell.text or "").strip()
                if overwrite or current == "":
                    w, s = pairs[placed]
                    set_cell_centered(cell, w, s)
                    placed += 1

    if out_path is None:
        root, ext = os.path.splitext(docx_path)
        out_path = f"{root}{lang_suffix}_filled{ext}"
    doc.save(out_path)
    return placed, total_cells, out_path

def get_app_dir():
    if getattr(sys, 'frozen', False):
        return os.path.dirname(sys.executable)
    return os.path.dirname(os.path.abspath(__file__))

# ---------- UI ----------
class App(tk.Tk):
    def __init__(self):
        super().__init__()
        self.title("DOCX Tablo Doldurucu")
        self.geometry("1100x820")
        self.minsize(900, 600)

        # Arama indeksleri: her obje {w, s, src}  src: "de_tum"|"de_active"|"tr"
        self.search_index_de: List[dict] = []
        self.search_index_tr: List[dict] = []
        # Listbox görünümü için son hits (satır -> obje)
        self.search_hits_de: List[dict] = []
        self.search_hits_tr: List[dict] = []

        top_bar = tk.Frame(self)
        top_bar.pack(fill="x", padx=12, pady=8)

        # DOCX doldurma için dil seçimi
        self.lang_var = tk.StringVar(value="de")
        tk.Label(top_bar, text="Kelime dili: ", font=("Segoe UI", 10, "bold")).pack(side="left")
        tk.Radiobutton(top_bar, text="Almanca", variable=self.lang_var, value="de").pack(side="left", padx=(6, 12))
        tk.Radiobutton(top_bar, text="Türkçe", variable=self.lang_var, value="tr").pack(side="left")

        # Yön seçimi
        self.dir_var = tk.StringVar(value="front")
        dir_frame = tk.Frame(top_bar)
        dir_frame.pack(side="left", padx=(24, 0))
        tk.Label(dir_frame, text="Yazım yönü:", font=("Segoe UI", 10, "bold")).pack(side="left")
        tk.Radiobutton(dir_frame, text="Ön (üst → alt)", variable=self.dir_var, value="front").pack(side="left", padx=(6, 6))
        tk.Radiobutton(dir_frame, text="Arka (alt → üst)", variable=self.dir_var, value="back").pack(side="left")

        # Başlat butonu
        self.start_btn = tk.Button(top_bar, text="Başlat", font=("Segoe UI", 11, "bold"), command=self.on_start)
        self.start_btn.pack(side="right")

        # --- Almanca Arama + Opsiyonel Cümle ---
        de_frame = tk.LabelFrame(self, text="Almanca Arama / Ekle / Sil (tum + aktif; silme sadece aktifte)")
        de_frame.pack(fill="x", padx=12, pady=(6, 3))

        tk.Label(de_frame, text="Almanca Kelime:", font=("Segoe UI", 10, "bold")).grid(row=0, column=0, sticky="w")
        self.search_var_de = tk.StringVar()
        self.search_entry_de = tk.Entry(de_frame, textvariable=self.search_var_de, font=("Segoe UI", 10))
        self.search_entry_de.grid(row=0, column=1, sticky="we", padx=(6, 6))
        self.search_entry_de.bind("<KeyRelease>", self.on_search_de)
        self.search_entry_de.bind("<KeyRelease>", self.update_add_button_state, add="+")
        self.search_entry_de.bind("<Return>", lambda e: self.on_add_bilingual())

        tk.Label(de_frame, text="Cümle (opsiyonel):", font=("Segoe UI", 10, "bold")).grid(row=0, column=2, sticky="w")
        self.sentence_var_de = tk.StringVar()
        self.sentence_entry_de = tk.Entry(de_frame, textvariable=self.sentence_var_de, font=("Segoe UI", 10))
        self.sentence_entry_de.grid(row=0, column=3, sticky="we", padx=(6, 6))
        self.sentence_entry_de.bind("<Return>", lambda e: self.on_add_bilingual())

        de_frame.grid_columnconfigure(1, weight=2)
        de_frame.grid_columnconfigure(3, weight=2)

        # DE list + buttons
        de_list_bar = tk.Frame(self)
        de_list_bar.pack(fill="x", padx=12, pady=(0, 0))

        self.search_list_de = tk.Listbox(de_list_bar, height=7, font=("Consolas", 10))
        self.search_list_de.pack(side="left", fill="both", expand=True)
        self.search_list_de.bind("<Double-1>", self.on_search_select_de)
        self.search_list_de.bind("<<ListboxSelect>>", self.on_de_list_select)

        de_btns = tk.Frame(de_list_bar)
        de_btns.pack(side="right", fill="y", padx=(8, 0))
        self.del_btn_de = tk.Button(de_btns, text="Seçiliyi Sil (DE aktif)", command=self.on_delete_de, state="disabled")
        self.del_btn_de.pack(pady=(2, 2), anchor="e")

        # --- Türkçe Arama + Opsiyonel Cümle ---
        tr_frame = tk.LabelFrame(self, text="Türkçe Arama / Ekle / Sil (turkce_kelimeler.txt)")
        tr_frame.pack(fill="x", padx=12, pady=(6, 6))

        tk.Label(tr_frame, text="Türkçe Kelime:", font=("Segoe UI", 10, "bold")).grid(row=0, column=0, sticky="w")
        self.search_var_tr = tk.StringVar()
        self.search_entry_tr = tk.Entry(tr_frame, textvariable=self.search_var_tr, font=("Segoe UI", 10))
        self.search_entry_tr.grid(row=0, column=1, sticky="we", padx=(6, 6))
        self.search_entry_tr.bind("<KeyRelease>", self.on_search_tr)
        self.search_entry_tr.bind("<KeyRelease>", self.update_add_button_state, add="+")
        self.search_entry_tr.bind("<Return>", lambda e: self.on_add_bilingual())

        tk.Label(tr_frame, text="Cümle (opsiyonel):", font=("Segoe UI", 10, "bold")).grid(row=0, column=2, sticky="w")
        self.sentence_var_tr = tk.StringVar()
        self.sentence_entry_tr = tk.Entry(tr_frame, textvariable=self.sentence_var_tr, font=("Segoe UI", 10))
        self.sentence_entry_tr.grid(row=0, column=3, sticky="we", padx=(6, 6))
        self.sentence_entry_tr.bind("<Return>", lambda e: self.on_add_bilingual())

        tr_frame.grid_columnconfigure(1, weight=2)
        tr_frame.grid_columnconfigure(3, weight=2)

        # TR list + buttons
        tr_list_bar = tk.Frame(self)
        tr_list_bar.pack(fill="x", padx=12, pady=(0, 0))

        self.search_list_tr = tk.Listbox(tr_list_bar, height=7, font=("Consolas", 10))
        self.search_list_tr.pack(side="left", fill="both", expand=True)
        self.search_list_tr.bind("<Double-1>", self.on_search_select_tr)
        self.search_list_tr.bind("<<ListboxSelect>>", self.on_tr_list_select)

        tr_btns = tk.Frame(tr_list_bar)
        tr_btns.pack(side="right", fill="y", padx=(8, 0))
        self.del_btn_tr = tk.Button(tr_btns, text="Seçiliyi Sil (TR)", command=self.on_delete_tr, state="disabled")
        self.del_btn_tr.pack(pady=(2, 2), anchor="e")

        # --- Çift Ekle (DE+TR) Butonu ---
        add_bar = tk.Frame(self)
        add_bar.pack(fill="x", padx=12, pady=(4, 6))
        self.add_btn = tk.Button(add_bar, text="Ekle (DE + TR)", command=self.on_add_bilingual, state="disabled")
        self.add_btn.pack(side="right")

        # Log alanı
        self.log = scrolledtext.ScrolledText(self, wrap="word", height=12, font=("Consolas", 10))
        self.log.pack(fill="both", expand=True, padx=12, pady=(0, 12))

        sys.stdout = TextToWidget(self.log)
        sys.stderr = TextToWidget(self.log, tag="err")
        self.log.tag_config("err", foreground="red")

        # Başlangıç
        self.print_intro()
        self.check_de_overlaps_on_start()
        self.index_de_words()
        self.index_tr_words()

    def print_intro(self):
        app_dir = get_app_dir()
        print("=== Teşhis ===")
        print(f"Python exe     : {sys.executable}")
        print(f"Çalışma dizini : {os.getcwd()}")
        print(f"Uygulama dizini: {app_dir}")
        print(f"DOCX varsayılan: {os.path.join(app_dir, 'bostablo.docx')}")
        print("TXT dosyaları:")
        print(f"  Almanca (aktif): {os.path.join(app_dir, 'almanca_kelimeler.txt')}")
        print(f"  Almanca (tüm) : {os.path.join(app_dir, 'almanca_kelimeler_tum.txt')}")
        print(f"  Türkçe        : {os.path.join(app_dir, 'turkce_kelimeler.txt')}")
        print("===============")

    def check_de_overlaps_on_start(self):
        try:
            app_dir = get_app_dir()
            path_all = os.path.join(app_dir, "almanca_kelimeler_tum.txt")
            path_cur = os.path.join(app_dir, "almanca_kelimeler.txt")
            print("\n=== Açılış Kontrolü: Almanca overlap ===")
            if not os.path.exists(path_all) or not os.path.exists(path_cur):
                print("Uyarı: Almanca dosyalar eksik, kontrol atlandı.")
                return
            pairs_all = load_text_pairs(path_all)
            pairs_cur = load_text_pairs(path_cur)
            all_words = {w.strip() for (w, s) in pairs_all if w}
            all_sents = {s.strip() for (w, s) in pairs_all if s}
            any_found = False
            for (w, s) in pairs_cur:
                if w and w.strip() in all_words:
                    any_found = True
                    print(f"[KELİME] Eşleşti: {w.strip()}", file=sys.stderr)
                if s and s.strip() in all_sents:
                    any_found = True
                    print(f"[CÜMLE] Eşleşti: {s.strip()}", file=sys.stderr)
            if not any_found:
                print("Eşleşme bulunamadı.")
            print("=== Kontrol bitti ===\n")
        except Exception as e:
            print("Açılış kontrolünde hata:", e, file=sys.stderr)

    # --- İndeksleme ---
    def index_de_words(self):
        """almanca_kelimeler_tum.txt + almanca_kelimeler.txt -> birleşik indeks ({w,s,src})."""
        try:
            app_dir = get_app_dir()
            path_all = os.path.join(app_dir, "almanca_kelimeler_tum.txt")
            path_cur = os.path.join(app_dir, "almanca_kelimeler.txt")
            self.search_index_de = []
            if os.path.exists(path_all):
                for w, s in load_text_pairs(path_all):
                    self.search_index_de.append({"w": w, "s": s, "src": "de_tum"})
            else:
                print("Uyarı: almanca_kelimeler_tum.txt yok, DE arama eksik.")
            if os.path.exists(path_cur):
                for w, s in load_text_pairs(path_cur):
                    self.search_index_de.append({"w": w, "s": s, "src": "de_active"})
            else:
                print("Uyarı: almanca_kelimeler.txt yok, DE arama eksik.")
            print(f"DE arama indeksi: {len(self.search_index_de)} kayıt (tum + aktif).")
        except Exception as e:
            print("Arama indeksleme hatası (DE):", e, file=sys.stderr)
            self.search_index_de = []

    def index_tr_words(self):
        """turkce_kelimeler.txt -> indeks ({w,s,src:'tr'})."""
        try:
            app_dir = get_app_dir()
            path_tr = os.path.join(app_dir, "turkce_kelimeler.txt")
            self.search_index_tr = []
            if os.path.exists(path_tr):
                for w, s in load_text_pairs(path_tr):
                    self.search_index_tr.append({"w": w, "s": s, "src": "tr"})
                print(f"TR arama indeksi: {len(self.search_index_tr)} kayıt.")
            else:
                print("Uyarı: turkce_kelimeler.txt yok, TR arama devre dışı.")
        except Exception as e:
            print("Arama indeksleme hatası (TR):", e, file=sys.stderr)
            self.search_index_tr = []

    # --- Arama ---
    def on_search_de(self, event=None):
        query = self.search_var_de.get().strip().casefold()
        self.search_list_de.delete(0, "end")
        self.search_hits_de = []
        if not query:
            self.del_btn_de.config(state="disabled")
            return
        for idx, item in enumerate(self.search_index_de, start=1):
            w, s = item["w"], item["s"]
            haystack = f"{w} {s}".strip().casefold()
            if query in haystack:
                disp = f"{idx}. {w}" + (f" → {s}" if s else "")
                if item["src"] == "de_tum":
                    disp += "  [tum]"   # görsel ipucu: silinemez
                else:
                    disp += "  [aktif]"
                self.search_list_de.insert("end", disp)
                self.search_hits_de.append(item)
        self.on_de_list_select()

    def on_search_tr(self, event=None):
        query = self.search_var_tr.get().strip().casefold()
        self.search_list_tr.delete(0, "end")
        self.search_hits_tr = []
        if not query:
            self.del_btn_tr.config(state="disabled")
            return
        for idx, item in enumerate(self.search_index_tr, start=1):
            w, s = item["w"], item["s"]
            haystack = f"{w} {s}".strip().casefold()
            if query in haystack:
                disp = f"{idx}. {w}" + (f" → {s}" if s else "")
                self.search_list_tr.insert("end", disp)
                self.search_hits_tr.append(item)
        self.on_tr_list_select()

    def on_search_select_de(self, event=None):
        try:
            sel = self.search_list_de.get(self.search_list_de.curselection())
            print(f"[DE Arama seçildi] {sel}")
        except Exception:
            pass

    def on_search_select_tr(self, event=None):
        try:
            sel = self.search_list_tr.get(self.search_list_tr.curselection())
            print(f"[TR Arama seçildi] {sel}")
        except Exception:
            pass

    # --- Silme butonlarını yönet ---
    def on_de_list_select(self, event=None):
        try:
            i = self.search_list_de.curselection()
            if not i:
                self.del_btn_de.config(state="disabled")
                return
            item = self.search_hits_de[i[0]]
            # sadece aktif dosyadan silinebilir
            self.del_btn_de.config(state=("normal" if item["src"] == "de_active" else "disabled"))
        except Exception:
            self.del_btn_de.config(state="disabled")

    def on_tr_list_select(self, event=None):
        try:
            i = self.search_list_tr.curselection()
            if not i:
                self.del_btn_tr.config(state="disabled")
                return
            # TR her zaman silinebilir (kaynak dosya tek)
            self.del_btn_tr.config(state="normal")
        except Exception:
            self.del_btn_tr.config(state="disabled")

    # --- Dosyadan kayıt silme yardımcıları ---
    def remove_from_file(self, file_path: str, word: str, sentence: str) -> int:
        """file_path içindeki tam eşleşen (w==word and s==sentence) kayıtları kaldırır, sayıyı döner."""
        if not os.path.exists(file_path):
            return 0
        pairs = load_text_pairs(file_path)
        before = len(pairs)
        pairs = [(w, s) for (w, s) in pairs if not (w.strip() == word.strip() and s.strip() == sentence.strip())]
        removed = before - len(pairs)
        if removed > 0:
            write_pairs(file_path, pairs)
        return removed

    # --- Silme işlemleri ---
    def on_delete_de(self):
        """DE listesinde seçili öğe aktif dosyadaysa sil."""
        try:
            i = self.search_list_de.curselection()
            if not i:
                return
            item = self.search_hits_de[i[0]]
            if item["src"] != "de_active":
                messagebox.showinfo("Bilgi", "Bu kayıt 'almanca_kelimeler_tum.txt' kaynağından. Silinemez.")
                return
            app_dir = get_app_dir()
            path_de = os.path.join(app_dir, "almanca_kelimeler.txt")
            removed = self.remove_from_file(path_de, item["w"], item["s"])
            print(f"[Silme-DE] {removed} satır kaldırıldı -> {path_de}")
            # tekrar indeksle + aramayı tazele
            self.index_de_words()
            self.on_search_de()
        except Exception as e:
            print(f"Silme hatası (DE): {e}", file=sys.stderr)

    def on_delete_tr(self):
        """TR listesinde seçili öğeyi turkce_kelimeler.txt'den sil."""
        try:
            i = self.search_list_tr.curselection()
            if not i:
                return
            item = self.search_hits_tr[i[0]]
            app_dir = get_app_dir()
            path_tr = os.path.join(app_dir, "turkce_kelimeler.txt")
            removed = self.remove_from_file(path_tr, item["w"], item["s"])
            print(f"[Silme-TR] {removed} satır kaldırıldı -> {path_tr}")
            # tekrar indeksle + aramayı tazele
            self.index_tr_words()
            self.on_search_tr()
        except Exception as e:
            print(f"Silme hatası (TR): {e}", file=sys.stderr)

    # --- Ekle (DE + TR) ---
    def update_add_button_state(self, event=None):
        """Cümleler opsiyonel; buton, iki kelime alanı da doluysa aktif."""
        de_ok = bool(self.search_var_de.get().strip())
        tr_ok = bool(self.search_var_tr.get().strip())
        self.add_btn.config(state=("normal" if (de_ok and tr_ok) else "disabled"))

    def on_add_bilingual(self):
        """
        Almanca ve Türkçe alanlardan aynı anda ekler.
        Yazım: cümle varsa -> kelime,cümle;  yoksa -> kelime,;
        """
        word_de = self.search_var_de.get().strip()
        sent_de = self.sentence_var_de.get().strip()
        word_tr = self.search_var_tr.get().strip()
        sent_tr = self.sentence_var_tr.get().strip()

        if not word_de or not word_tr:
            messagebox.showwarning("Uyarı", "Almanca ve Türkçe kelime alanları dolu olmalıdır.")
            return

        # Temizlik
        if word_de.endswith(";"): word_de = word_de[:-1].strip()
        if word_de.endswith(","): word_de = word_de[:-1].strip()
        if word_tr.endswith(";"): word_tr = word_tr[:-1].strip()
        if word_tr.endswith(","): word_tr = word_tr[:-1].strip()
        if sent_de.endswith(";"): sent_de = sent_de[:-1].strip()
        if sent_tr.endswith(";"): sent_tr = sent_tr[:-1].strip()

        app_dir = get_app_dir()
        path_de = os.path.join(app_dir, "almanca_kelimeler.txt")
        path_tr = os.path.join(app_dir, "turkce_kelimeler.txt")

        try:
            os.makedirs(app_dir, exist_ok=True)
            # Almanca yaz
            with open(path_de, "a", encoding="utf-8") as fde:
                if sent_de:
                    fde.write(f"{word_de},{sent_de};\n")
                else:
                    fde.write(f"{word_de},;\n")
            # Türkçe yaz
            with open(path_tr, "a", encoding="utf-8") as ftr:
                if sent_tr:
                    ftr.write(f"{word_tr},{sent_tr};\n")
                else:
                    ftr.write(f"{word_tr},;\n")

            print(f"[Eklendi] DE -> {word_de}{(' , ' + sent_de) if sent_de else ''};  -> {path_de}")
            print(f"[Eklendi] TR -> {word_tr}{(' , ' + sent_tr) if sent_tr else ''};  -> {path_tr}")

            # Ekledikten sonra indeksleri yenile + mevcut sorguları çalıştır
            self.index_de_words()
            self.index_tr_words()
            self.on_search_de()
            self.on_search_tr()
        except Exception as e:
            print(f"Ekleme hatası (DE+TR): {e}", file=sys.stderr)

    # --- DOCX doldurma ---
    def on_start(self):
        self.start_btn.config(state="disabled")
        t = threading.Thread(target=self.run_job, daemon=True)
        t.start()

    def run_job(self):
        try:
            app_dir = get_app_dir()
            docx_path = os.path.join(app_dir, "bostablo.docx")
            lang = self.lang_var.get()
            if lang == "de":
                txt_name = "almanca_kelimeler.txt"
                lang_suffix = "_de"
            else:
                txt_name = "turkce_kelimeler.txt"
                lang_suffix = "_tr"
            txt_path = os.path.join(app_dir, txt_name)
            overwrite = False
            direction = self.dir_var.get()

            print("\n>>> Çalışma başlatıldı...")
            print(f"DOCX yolu : {docx_path}")
            print(f"TXT yolu  : {txt_path}")
            if not os.path.exists(docx_path):
                print("HATA: bostablo.docx bulunamadı!", file=sys.stderr)
                return
            if not os.path.exists(txt_path):
                print(f"HATA: {txt_name} bulunamadı!", file=sys.stderr)
                return

            pairs = load_text_pairs(txt_path)
            if not pairs:
                print("HATA: TXT boş ya da yanlış format.", file=sys.stderr)
                return

            placed, total_cells, out_path = fill_docx_tables(
                docx_path, pairs,
                overwrite=overwrite,
                out_path=None,
                direction=direction,
                lang_suffix=lang_suffix
            )
            remaining = max(0, len(pairs) - placed)
            print(f"Toplam hücre : {total_cells}")
            print(f"Yerleştirilen: {placed}")
            if remaining > 0:
                print(f"Kalan çift   : {remaining} (hücre yetmedi)")
            print(f"Kayıt        : {out_path}")
            print(">>> Bitti.\n")
        except Exception as e:
            print("HATA:", e, file=sys.stderr)
            print(traceback.format_exc(), file=sys.stderr)
        finally:
            self.start_btn.config(state="normal")

class TextToWidget:
    def __init__(self, widget: scrolledtext.ScrolledText, tag: str = None):
        self.widget = widget
        self.tag = tag
    def write(self, s):
        if not s: return
        self.widget.after(0, self._append, s)
    def flush(self): pass
    def _append(self, s):
        if self.tag:
            self.widget.insert("end", s, self.tag)
        else:
            self.widget.insert("end", s)
        self.widget.see("end")

if __name__ == "__main__":
    App().mainloop()
