import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft, ArrowRight, Building2, User, MapPin, Calendar,
  ChevronDown, Check, Plus, Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { createProject } from "@/api/projects";
import { useAdminLang } from "@/hooks/useAdminLang";
import { COMMON, DEFAULT_STAGES, PROJECT_TYPES, savedTerm, showTerm } from "@/lib/adminText";
import "@/styles/urdu-font.css";

const UR = {
  ...COMMON.ur,
  title: "نیا پروجیکٹ",
  intro: "تفصیلات بھریں — مراحل پہلے سے طے شدہ ہیں۔",
  detailsHeading: "پروجیکٹ کی تفصیلات",
  nameExample: "مثلاً: درمنگی پلازہ بلاک-بی",
  clientExample: "مثلاً: جناب احمد خلیل",
  addressExample: "مثلاً: گلی نمبر ۴، وارسک روڈ، پشاور",
  type: "پروجیکٹ کی قسم",
  stageCount: (n: number) => `${n} مراحل`,
  stagesIntro: "طے شدہ مراحل پہلے سے موجود ہیں۔ ضرورت کے مطابق شامل یا حذف کریں۔",
  add: "شامل کریں",
  newStage: "نیا مرحلہ شامل کریں...",
  create: "پروجیکٹ بنائیں",
  creating: "بنایا جا رہا ہے...",
  created: "پروجیکٹ بن گیا",
  createFailed: "پروجیکٹ نہیں بن سکا",
  errors: {
    name: "پروجیکٹ کا نام ضروری ہے۔",
    clientName: "کلائنٹ کا نام ضروری ہے۔",
    address: "پتہ ضروری ہے۔",
    startDate: "شروع کی تاریخ ضروری ہے۔",
    stages: "کم از کم ایک مرحلہ ضروری ہے۔",
  },
};

const EN: typeof UR = {
  ...COMMON.en,
  title: "New project",
  intro: "Fill in the details. The usual stages are already listed.",
  detailsHeading: "Project details",
  nameExample: "Example: Darmangi Plaza Block B",
  clientExample: "Example: Ahmad Khalil",
  addressExample: "Example: Street 4, Warsak Road, Peshawar",
  type: "Project type",
  stageCount: (n) => (n === 1 ? "1 stage" : `${n} stages`),
  stagesIntro: "The usual stages are already here. Add or remove them as needed.",
  add: "Add",
  newStage: "Add a new stage...",
  create: "Create project",
  creating: "Creating...",
  created: "Project created",
  createFailed: "The project could not be created",
  errors: {
    name: "Enter the project name.",
    clientName: "Enter the client name.",
    address: "Enter the address.",
    startDate: "Choose a start date.",
    stages: "Add at least one stage.",
  },
};

const TEXT = { ur: UR, en: EN };

export default function AdminNewProject() {
  const navigate = useNavigate();
  const { lang, isUrdu, root, rootClass } = useAdminLang();
  const t = TEXT[lang];
  const BackIcon = isUrdu ? ArrowRight : ArrowLeft;
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: "",
    clientName: "",
    address: "",
    type: PROJECT_TYPES[0],
    startDate: new Date().toISOString().split("T")[0],
  });

  // Saved names (Urdu for the built-in ones); showTerm() translates them on screen.
  const [stages, setStages] = useState<string[]>(DEFAULT_STAGES);
  const [newStage, setNewStage] = useState("");
  const [typeOpen, setTypeOpen] = useState(false);
  const [errors, setErrors] = useState<{ [field in keyof typeof UR.errors]?: boolean }>({});

  const { mutate: submitProject, isPending: loading } = useMutation({
    mutationFn: () =>
      createProject({
        name: form.name.trim(),
        clientName: form.clientName.trim(),
        address: form.address.trim(),
        type: form.type,
        startDate: form.startDate,
        stageNames: stages,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success(t.created);
      navigate("/admin/dashboard");
    },
    onError: () => toast.error(t.createFailed),
  });

  const set = (field: string, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: false }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.name.trim())       e.name       = true;
    if (!form.clientName.trim()) e.clientName = true;
    if (!form.address.trim())    e.address    = true;
    if (!form.startDate)         e.startDate  = true;
    if (stages.length === 0)     e.stages     = true;
    return e;
  };

  const addStage = () => {
    const name = savedTerm(newStage);
    if (!name) return;
    setStages((s) => [...s, name]);
    setNewStage("");
    setErrors((e) => ({ ...e, stages: false }));
  };

  const removeStage = (index: number) => setStages((s) => s.filter((_, i) => i !== index));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    submitProject();
  };

  return (
    <div {...root} className={`${rootClass} min-h-screen bg-gray-950 text-white`}>
      <AdminSidebar />

      {/* ── Main ── */}
      <main className="md:ms-60 p-8 pt-20 md:pt-8 max-w-3xl">
        {/* Back */}
        <button
          onClick={() => navigate("/admin/dashboard")}
          className="flex items-center gap-2 text-white/40 hover:text-white text-sm mb-4 transition-colors ltr:flex-row-reverse"
        >
          {t.dashboard} <BackIcon className="w-4 h-4" />
        </button>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white">{t.title}</h1>
          <p className="text-white/40 text-sm mt-0.5">
            {t.intro}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ── Project Details ── */}
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6 space-y-5">
              <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider ltr:normal-case ltr:tracking-normal">
                {t.detailsHeading}
              </h2>

              {/* Name */}
              <div className="space-y-1.5">
                <Label className="text-white/70 text-sm">{t.projectName}</Label>
                <div className="relative">
                  <Building2 className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input
                    placeholder={t.nameExample}
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    className="ps-10 bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary"
                  />
                </div>
                {errors.name && <p className="text-xs text-red-400">{t.errors.name}</p>}
              </div>

              {/* Client Name */}
              <div className="space-y-1.5">
                <Label className="text-white/70 text-sm">{t.clientName}</Label>
                <div className="relative">
                  <User className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input
                    placeholder={t.clientExample}
                    value={form.clientName}
                    onChange={(e) => set("clientName", e.target.value)}
                    className="ps-10 bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary"
                  />
                </div>
                {errors.clientName && <p className="text-xs text-red-400">{t.errors.clientName}</p>}
              </div>

              {/* Address */}
              <div className="space-y-1.5">
                <Label className="text-white/70 text-sm">{t.address}</Label>
                <div className="relative">
                  <MapPin className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                  <Input
                    placeholder={t.addressExample}
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                    className="ps-10 bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary"
                  />
                </div>
                {errors.address && <p className="text-xs text-red-400">{t.errors.address}</p>}
              </div>

              {/* Type + Date */}
              <div className="grid grid-cols-2 gap-4">
                {/* Type */}
                <div className="space-y-1.5">
                  <Label className="text-white/70 text-sm">{t.type}</Label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setTypeOpen(!typeOpen)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-md bg-white/10 border border-white/20 text-white text-sm hover:border-white/40 transition-colors"
                    >
                      {showTerm(form.type, lang)}
                      <ChevronDown className={`w-4 h-4 text-white/40 transition-transform ${typeOpen ? "rotate-180" : ""}`} />
                    </button>
                    {typeOpen && (
                      <div className="absolute top-full right-0 mt-1 w-full bg-secondary border border-white/20 rounded-md overflow-hidden z-10 shadow-xl">
                        {PROJECT_TYPES.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => { set("type", type); setTypeOpen(false); }}
                            className="w-full flex items-center justify-between px-3 py-2 text-sm text-white hover:bg-white/10 transition-colors ltr:flex-row-reverse ltr:justify-end ltr:gap-2"
                          >
                            {form.type === type && <Check className="w-3.5 h-3.5 text-primary" />}
                            {showTerm(type, lang)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Start date */}
                <div className="space-y-1.5">
                  <Label className="text-white/70 text-sm">{t.startDate}</Label>
                  <div className="relative">
                    <Calendar className="ltr:max-sm:hidden absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
                    <Input
                      type="date"
                      value={form.startDate}
                      onChange={(e) => set("startDate", e.target.value)}
                      className={`${isUrdu ? "pr-10" : "sm:pl-10"} bg-white/10 border-white/20 text-white focus:border-primary [color-scheme:dark]`}
                      dir="ltr"
                    />
                  </div>
                  {errors.startDate && <p className="text-xs text-red-400">{t.errors.startDate}</p>}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ── Stages ── */}
          <Card className="bg-white/5 border-white/10">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between ltr:flex-row-reverse">
                <span className="text-xs text-white/30">{t.stageCount(stages.length)}</span>
                <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider ltr:normal-case ltr:tracking-normal">
                  {t.buildStages}
                </h2>
              </div>

              <p className="text-xs text-white/40 text-start">
                {t.stagesIntro}
              </p>

              <div className="space-y-2">
                {stages.map((stage, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 group ltr:flex-row-reverse"
                  >
                    <button
                      type="button"
                      onClick={() => removeStage(i)}
                      className="text-white/20 hover:text-red-400 transition-colors opacity-100 md:opacity-0 md:group-hover:opacity-100 flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <span className="flex-1 text-sm text-white text-start">{showTerm(stage, lang)}</span>
                    <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0">
                      {i + 1}
                    </span>
                  </div>
                ))}
              </div>

              {errors.stages && <p className="text-xs text-red-400 text-start">{t.errors.stages}</p>}

              {/* Add custom stage */}
              <div className="flex gap-2 pt-1 ltr:flex-row-reverse">
                <Button
                  type="button"
                  onClick={addStage}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10 gap-1.5 flex-shrink-0"
                >
                  <Plus className="w-4 h-4" /> {t.add}
                </Button>
                <Input
                  placeholder={t.newStage}
                  value={newStage}
                  onChange={(e) => setNewStage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addStage())}
                  className="bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary"
                />
              </div>
            </CardContent>
          </Card>

          {/* ── Actions ── */}
          <div className="flex gap-3 justify-end pb-8 ltr:justify-start">
            <Button
              type="submit"
              disabled={loading}
              className="bg-primary hover:bg-primary/90 text-white font-semibold px-8"
            >
              {loading ? t.creating : t.create}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/admin/dashboard")}
              className="border-white/20 text-white hover:bg-white/10"
            >
              {t.cancel}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
