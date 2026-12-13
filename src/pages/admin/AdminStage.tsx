import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2, Clock, Circle, ChevronLeft, ChevronRight,
  Upload, Link2, ImageIcon, Video, Trash2, Pencil,
  Check, X, Play, ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { getStageDetail, updateStageStatus } from "@/api/stages";
import { uploadMediaFile, addVideoLink, updateMediaCaption, deleteMedia } from "@/api/media";
import type { MediaItem, StageStatus } from "@/api/types";
import { useAdminLang } from "@/hooks/useAdminLang";
import { COMMON, showTerm } from "@/lib/adminText";
import "@/styles/urdu-font.css";

const STAGE_STATUSES: { value: StageStatus; icon: React.ElementType; cls: string }[] = [
  { value: "not_started", icon: Circle,       cls: "border-white/20 text-white/50 hover:bg-white/10" },
  { value: "in_progress", icon: Clock,        cls: "border-primary/50 text-primary hover:bg-primary/10" },
  { value: "completed",   icon: CheckCircle2, cls: "border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10" },
];

// Matches this Cloudinary account's free-tier limits (Settings → Usage).
const MAX_IMAGE_SIZE_MB = 10;
const MAX_VIDEO_SIZE_MB = 100;
const MAX_IMAGE_SIZE_BYTES = MAX_IMAGE_SIZE_MB * 1024 * 1024;
const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

const UR = {
  ...COMMON.ur,
  statuses: { not_started: "شروع نہیں ہوا", in_progress: COMMON.ur.inProgress, completed: COMMON.ur.completed },
  statusChanged: (status: string) => `مرحلہ "${status}" کر دیا گیا`,
  statusFailed: "حیثیت تبدیل نہیں ہو سکی",
  stageStatus: "مرحلے کی حیثیت",
  photosAdded: (n: number) => `${n} تصویر${n > 1 ? "یں" : ""} شامل ہو گئی`,
  photoFailed: "تصویر اپلوڈ نہیں ہو سکی",
  filesTooBig: (n: number) => `${n} فائل${n > 1 ? "یں" : ""} ${MAX_IMAGE_SIZE_MB}MB سے بڑی ہیں اور شامل نہیں کی گئیں`,
  videoAdded: "ویڈیو شامل ہو گئی",
  videoFailed: "ویڈیو اپلوڈ نہیں ہو سکی",
  videoTooBig: `ویڈیو ${MAX_VIDEO_SIZE_MB}MB سے بڑی ہے اور اپلوڈ نہیں ہو سکتی`,
  linkAdded: "ویڈیو لنک شامل ہو گیا",
  linkFailed: "لنک شامل نہیں ہو سکا",
  linkMissing: "براہ کرم ویڈیو لنک درج کریں",
  captionFailed: "عنوان محفوظ نہیں ہو سکا",
  mediaDeleted: "میڈیا ہٹا دیا گیا",
  mediaDeleteFailed: "میڈیا ہٹایا نہیں جا سکا",
  media: "میڈیا",
  photos: "تصاویر",
  videos: "ویڈیوز",
  addVideo: "ویڈیو شامل کریں",
  uploadingVideo: "اپلوڈ ہو رہی ہے...",
  addPhotos: "تصاویر شامل کریں",
  uploadingPhotos: "اپلوڈ ہو رہی ہیں...",
  uploadFile: "فائل اپلوڈ",
  pasteLink: "لنک چسپاں کریں",
  chooseVideo: "ویڈیو فائل منتخب کرنے کے لیے کلک کریں",
  videoTypes: `MP4، MOV، AVI قابل قبول ہیں — ${MAX_VIDEO_SIZE_MB}MB تک`,
  linkLabel: "یوٹیوب / گوگل ڈرائیو / کوئی بھی ویڈیو لنک",
  captionLabel: "عنوان (اختیاری)",
  captionExample: "مثلاً: دیوار معائنہ ویڈیو",
  addLink: "لنک شامل کریں",
  addingLink: "شامل ہو رہا ہے...",
  noMedia: "ابھی کوئی میڈیا نہیں ہے۔",
  noMediaHint: "اس مرحلے کی دستاویز کے لیے تصاویر یا ویڈیوز شامل کریں۔",
  writeCaption: "عنوان لکھیں...",
  noCaption: "کوئی عنوان نہیں",
  save: "محفوظ",
  uploadedVideo: "اپلوڈ کی گئی ویڈیو",
  backToProject: "پروجیکٹ پر واپس",
  deleteMediaTitle: "میڈیا حذف کریں؟",
  deleteMediaWarning: "یہ عمل واپس نہیں ہو سکتا۔",
};

const EN: typeof UR = {
  ...COMMON.en,
  statuses: { not_started: "Not started", in_progress: COMMON.en.inProgress, completed: COMMON.en.completed },
  statusChanged: (status) => `Stage marked "${status}"`,
  statusFailed: "The status could not be changed",
  stageStatus: "Stage status",
  photosAdded: (n) => (n === 1 ? "1 photo added" : `${n} photos added`),
  photoFailed: "The photo could not be uploaded",
  filesTooBig: (n) =>
    `${n === 1 ? "1 file is" : `${n} files are`} larger than ${MAX_IMAGE_SIZE_MB}MB and ${n === 1 ? "was" : "were"} not added`,
  videoAdded: "Video added",
  videoFailed: "The video could not be uploaded",
  videoTooBig: `The video is larger than ${MAX_VIDEO_SIZE_MB}MB and cannot be uploaded`,
  linkAdded: "Video link added",
  linkFailed: "The link could not be added",
  linkMissing: "Enter a video link",
  captionFailed: "The caption could not be saved",
  mediaDeleted: "Media deleted",
  mediaDeleteFailed: "The media could not be deleted",
  media: "Media",
  photos: "Photos",
  videos: "Videos",
  addVideo: "Add video",
  uploadingVideo: "Uploading...",
  addPhotos: "Add photos",
  uploadingPhotos: "Uploading...",
  uploadFile: "Upload file",
  pasteLink: "Paste link",
  chooseVideo: "Click to choose a video file",
  videoTypes: `MP4, MOV or AVI, up to ${MAX_VIDEO_SIZE_MB}MB`,
  linkLabel: "YouTube, Google Drive or any other video link",
  captionLabel: "Caption (optional)",
  captionExample: "Example: Wall inspection video",
  addLink: "Add link",
  addingLink: "Adding...",
  noMedia: "There is no media yet.",
  noMediaHint: "Add photos or videos to document this stage.",
  writeCaption: "Write a caption...",
  noCaption: "No caption",
  save: "Save",
  uploadedVideo: "Uploaded video",
  backToProject: "Back to project",
  deleteMediaTitle: "Delete this media?",
  deleteMediaWarning: "This cannot be undone.",
};

const TEXT = { ur: UR, en: EN };

const statusActiveCls: Record<StageStatus, string> = {
  not_started: "bg-white/10 border-white/30 text-white",
  in_progress: "bg-primary/20 border-primary text-primary",
  completed:   "bg-emerald-500/20 border-emerald-500 text-emerald-400",
};

export default function AdminStage() {
  const { id, stageId } = useParams<{ id: string; stageId: string }>();
  const navigate = useNavigate();
  const { lang, root, rootClass } = useAdminLang();
  const t = TEXT[lang];
  const queryClient = useQueryClient();

  const { data: stage, isLoading } = useQuery({
    queryKey: ["stage", stageId],
    queryFn: () => getStageDetail(stageId!),
    enabled: !!stageId,
  });

  const [addMode, setAddMode] = useState<null | "photo" | "video">(null);
  const [videoTab, setVideoTab] = useState<"upload" | "link">("upload");
  const [videoLink, setVideoLink] = useState("");
  const [videoLinkCaption, setVideoLinkCaption] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [mediaToDelete, setMediaToDelete] = useState<string | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["stage", stageId] });
    queryClient.invalidateQueries({ queryKey: ["project", id] });
  };

  const statusMutation = useMutation({
    mutationFn: (s: StageStatus) => updateStageStatus(stageId!, s),
    onSuccess: (_d, s) => {
      refresh();
      toast.success(t.statusChanged(t.statuses[s]));
    },
    onError: () => toast.error(t.statusFailed),
  });

  const uploadPhotos = useMutation({
    mutationFn: (files: File[]) =>
      Promise.all(files.map((f) => uploadMediaFile(stageId!, f, "image"))),
    onSuccess: (items) => {
      refresh();
      toast.success(t.photosAdded(items.length));
    },
    onError: () => toast.error(t.photoFailed),
  });

  const uploadVideo = useMutation({
    mutationFn: (file: File) => uploadMediaFile(stageId!, file, "video_file"),
    onSuccess: () => { refresh(); toast.success(t.videoAdded); },
    onError: () => toast.error(t.videoFailed),
  });

  const addLink = useMutation({
    mutationFn: () => addVideoLink(stageId!, videoLink.trim(), videoLinkCaption.trim()),
    onSuccess: () => {
      refresh();
      setVideoLink("");
      setVideoLinkCaption("");
      setAddMode(null);
      toast.success(t.linkAdded);
    },
    onError: () => toast.error(t.linkFailed),
  });

  const saveCaptionMut = useMutation({
    mutationFn: (vars: { id: string; caption: string }) => updateMediaCaption(vars.id, vars.caption),
    onSuccess: () => { refresh(); setEditingId(null); },
    onError: () => toast.error(t.captionFailed),
  });

  const deleteMut = useMutation({
    mutationFn: (mediaId: string) => deleteMedia(mediaId),
    onSuccess: () => { refresh(); setMediaToDelete(null); toast.success(t.mediaDeleted); },
    onError: () => toast.error(t.mediaDeleteFailed),
  });

  const handleStatusChange = (s: StageStatus) => statusMutation.mutate(s);

  const handlePhotoFiles = (files: FileList | null) => {
    if (!files || !files.length) return;
    const all = Array.from(files);
    const oversized = all.filter((f) => f.size > MAX_IMAGE_SIZE_BYTES);
    const valid = all.filter((f) => f.size <= MAX_IMAGE_SIZE_BYTES);
    if (oversized.length) {
      toast.error(t.filesTooBig(oversized.length));
    }
    if (!valid.length) return;
    setAddMode(null);
    uploadPhotos.mutate(valid);
  };

  const handleVideoFile = (files: FileList | null) => {
    if (!files || !files[0]) return;
    const file = files[0];
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      toast.error(t.videoTooBig);
      return;
    }
    setAddMode(null);
    uploadVideo.mutate(file);
  };

  const handleAddVideoLink = () => {
    if (!videoLink.trim()) { toast.error(t.linkMissing); return; }
    addLink.mutate();
  };

  const startEdit   = (item: MediaItem) => { setEditingId(item.id); setEditCaption(item.caption); };
  const saveCaption = (mediaId: string) => saveCaptionMut.mutate({ id: mediaId, caption: editCaption });
  const deleteItem  = (mediaId: string) => deleteMut.mutate(mediaId);

  if (isLoading || !stage) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const stageName = showTerm(stage.name, lang);
  const media = stage.media;
  const images = media.filter((m) => m.type === "image");
  const videos = media.filter((m) => m.type !== "image");

  return (
    <div {...root} className={`${rootClass} min-h-screen bg-gray-950 text-white`}>
      <AdminSidebar />

      {/* ── Main ── */}
      <main className="p-8 pt-20 md:pt-8 max-w-5xl md:ms-60">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-white/40 mb-6 justify-end ltr:flex-row-reverse">
          <span className="text-white">{stageName}</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <button onClick={() => navigate(`/admin/projects/${id}`)} className="hover:text-white transition-colors">
            {stage.projectName}
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <button onClick={() => navigate("/admin/dashboard")} className="hover:text-white transition-colors">
            {t.dashboard}
          </button>
        </div>

        {/* Stage header */}
        <div className="mb-8 text-start">
          <div className="flex items-center gap-3 mb-1 justify-end ltr:flex-row-reverse">
            <h1 className="text-2xl font-bold text-white">{stageName}</h1>
            <span className="text-white/30 font-mono text-sm">{String(stage.order).padStart(2, "0")}</span>
          </div>
          <p className="text-white/40 text-sm">{stage.projectName}</p>
        </div>

        {/* ── Status selector ── */}
        <Card className="bg-white/5 border-white/10 mb-8">
          <CardContent className="p-5">
            <p className="text-sm text-white/50 mb-3 text-start">{t.stageStatus}</p>
            <div className="flex gap-3 flex-wrap justify-end ltr:justify-start">
              {STAGE_STATUSES.map(({ value, icon: Icon, cls }) => (
                <button
                  key={value}
                  onClick={() => handleStatusChange(value)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ltr:flex-row-reverse ${
                    stage.status === value ? statusActiveCls[value] : `${cls} bg-transparent`
                  }`}
                >
                  {stage.status === value && <Check className="w-3.5 h-3.5" />}
                  {t.statuses[value]}
                  <Icon className="w-4 h-4" />
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Add media buttons ── */}
        <div className="flex items-center justify-between mb-4 ltr:flex-row-reverse ltr:max-sm:flex-col-reverse ltr:max-sm:items-start ltr:max-sm:gap-3">
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setAddMode(addMode === "video" ? null : "video")}
              disabled={uploadVideo.isPending || addLink.isPending}
              className="bg-primary hover:bg-primary/90 text-white gap-2">
              <Video className="w-4 h-4" /> {uploadVideo.isPending ? t.uploadingVideo : t.addVideo}
            </Button>
            <Button size="sm" variant="outline"
              onClick={() => { setAddMode("photo"); setTimeout(() => photoInputRef.current?.click(), 50); }}
              disabled={uploadPhotos.isPending}
              className="border-white/20 text-white hover:bg-white/10 gap-2">
              <ImageIcon className="w-4 h-4" /> {uploadPhotos.isPending ? t.uploadingPhotos : t.addPhotos}
            </Button>
          </div>
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider ltr:normal-case ltr:tracking-normal">
            {t.media} ({media.length})
          </h2>
        </div>

        {/* Hidden inputs */}
        <input ref={photoInputRef} type="file" accept="image/*" multiple className="hidden"
          onChange={(e) => handlePhotoFiles(e.target.files)} />
        <input ref={videoInputRef} type="file" accept="video/*" className="hidden"
          onChange={(e) => handleVideoFile(e.target.files)} />

        {/* ── Video panel ── */}
        {addMode === "video" && (
          <Card className="bg-white/5 border-primary/30 mb-6">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between ltr:flex-row-reverse">
                <button onClick={() => setAddMode(null)} className="text-white/30 hover:text-white transition-colors">
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-sm font-semibold text-white">{t.addVideo}</h3>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 p-1 bg-white/5 rounded-lg w-fit mr-auto">
                {(["link", "upload"] as const).map((tab) => (
                  <button key={tab} onClick={() => setVideoTab(tab)}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-medium transition-all ${
                      videoTab === tab ? "bg-white/15 text-white" : "text-white/40 hover:text-white"
                    }`}>
                    {tab === "upload"
                      ? <><Upload className="w-3.5 h-3.5" /> {t.uploadFile}</>
                      : <><Link2 className="w-3.5 h-3.5" /> {t.pasteLink}</>}
                  </button>
                ))}
              </div>

              {videoTab === "upload" ? (
                <button onClick={() => videoInputRef.current?.click()}
                  disabled={uploadVideo.isPending}
                  className="w-full border-2 border-dashed border-white/20 hover:border-primary/50 rounded-xl p-8 text-center transition-colors group disabled:opacity-50 disabled:hover:border-white/20">
                  <Upload className="w-8 h-8 text-white/30 group-hover:text-primary mx-auto mb-2 transition-colors" />
                  <p className="text-sm text-white/50 group-hover:text-white/70">
                    {uploadVideo.isPending ? t.uploadingVideo : t.chooseVideo}
                  </p>
                  <p className="text-xs text-white/25 mt-1">{t.videoTypes}</p>
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-white/50 block text-start">{t.linkLabel}</label>
                    <Input placeholder="https://youtube.com/watch?v=..." value={videoLink}
                      onChange={(e) => setVideoLink(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary text-left" dir="ltr" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-white/50 block text-start">{t.captionLabel}</label>
                    <Input placeholder={t.captionExample} value={videoLinkCaption}
                      onChange={(e) => setVideoLinkCaption(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/25 focus:border-primary" />
                  </div>
                  <div className="flex justify-end">
                    <Button onClick={handleAddVideoLink} disabled={addLink.isPending} className="bg-primary hover:bg-primary/90 text-white gap-2">
                      {addLink.isPending ? t.addingLink : t.addLink} <Link2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── Empty state ── */}
        {media.length === 0 && (
          <Card className="bg-white/3 border-white/8 border-dashed">
            <CardContent className="py-16 text-center">
              <ImageIcon className="w-10 h-10 text-white/15 mx-auto mb-3" />
              <p className="text-white/30 text-sm">{t.noMedia}</p>
              <p className="text-white/20 text-xs mt-1">{t.noMediaHint}</p>
            </CardContent>
          </Card>
        )}

        {/* ── Photo grid ── */}
        {images.length > 0 && (
          <div className="mb-8">
            <p className="text-xs text-white/30 uppercase tracking-wider ltr:normal-case ltr:tracking-normal font-medium mb-3 text-start">
              {t.photos} ({images.length})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {images.map((item) => (
                <div key={item.id} className="group relative rounded-xl overflow-hidden bg-white/5 border border-white/10 aspect-square">
                  <img src={item.url} alt={item.caption} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/60 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2.5">
                    <div className="flex justify-start gap-1.5">
                      <button onClick={() => setMediaToDelete(item.id)}
                        className="p-1.5 bg-red-500/30 hover:bg-red-500/50 rounded-lg transition-colors">
                        <Trash2 className="w-3.5 h-3.5 text-red-300" />
                      </button>
                      <button onClick={() => startEdit(item)}
                        className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition-colors">
                        <Pencil className="w-3.5 h-3.5 text-white" />
                      </button>
                    </div>
                    {item.caption && <p className="text-xs text-white/80 leading-snug text-start">{item.caption}</p>}
                  </div>

                  {editingId === item.id && (
                    <div className="absolute inset-0 bg-black/80 flex flex-col gap-2 p-3 justify-end">
                      <Input autoFocus value={editCaption} onChange={(e) => setEditCaption(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && saveCaption(item.id)}
                        placeholder={t.writeCaption}
                        className="bg-white/20 border-white/30 text-white placeholder:text-white/40 text-xs h-8" />
                      <div className="flex gap-1.5">
                        <button onClick={() => setEditingId(null)}
                          className="flex-1 py-1 bg-white/10 rounded text-white/60 text-xs">{t.cancel}</button>
                        <button onClick={() => saveCaption(item.id)}
                          className="flex-1 py-1 bg-primary rounded text-white text-xs font-medium">{t.save}</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Video list ── */}
        {videos.length > 0 && (
          <div className="mb-8">
            <p className="text-xs text-white/30 uppercase tracking-wider ltr:normal-case ltr:tracking-normal font-medium mb-3 text-start">
              {t.videos} ({videos.length})
            </p>
            <div className="space-y-3">
              {videos.map((item) => (
                <Card key={item.id} className="bg-white/5 border-white/10 group">
                  <CardContent className="p-4 flex items-center gap-4 ltr:flex-row-reverse">
                    {/* Actions */}
                    <div className="flex items-center gap-1.5 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex-shrink-0">
                      <button onClick={() => setMediaToDelete(item.id)}
                        className="p-1.5 bg-red-500/20 hover:bg-red-500/40 rounded-lg transition-colors">
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                      </button>
                      <button onClick={() => startEdit(item)}
                        className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">
                        <Pencil className="w-3.5 h-3.5 text-white/60" />
                      </button>
                      {item.type === "video_link" && (
                        <a href={item.url} target="_blank" rel="noopener noreferrer"
                          className="p-1.5 bg-white/10 hover:bg-white/20 rounded-lg transition-colors">
                          <ExternalLink className="w-3.5 h-3.5 text-white/60" />
                        </a>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0 text-right ltr:text-left">
                      {editingId === item.id ? (
                        <div className="flex gap-2 ltr:flex-row-reverse">
                          <button onClick={() => setEditingId(null)} className="p-1.5 bg-white/10 rounded text-white/50"><X className="w-3.5 h-3.5" /></button>
                          <button onClick={() => saveCaption(item.id)} className="p-1.5 bg-primary rounded text-white"><Check className="w-3.5 h-3.5" /></button>
                          <Input autoFocus value={editCaption} onChange={(e) => setEditCaption(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && saveCaption(item.id)}
                            className="bg-white/10 border-white/20 text-white text-sm h-8" />
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-white truncate">{item.caption || <span className="text-white/30 italic">{t.noCaption}</span>}</p>
                          <p className="text-xs text-white/30 mt-0.5 truncate" dir="ltr">
                            {item.type === "video_link" ? item.url : t.uploadedVideo} · {item.uploadedAt}
                          </p>
                        </>
                      )}
                    </div>

                    {/* Thumbnail */}
                    <div className="w-16 h-12 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden relative">
                      {item.type === "video_file" ? (
                        <>
                          <video src={item.url} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                            <Play className="w-4 h-4 text-white fill-white" />
                          </div>
                        </>
                      ) : (
                        <Play className="w-5 h-5 text-primary fill-primary" />
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Back */}
        <div className="pb-8 pt-2 flex justify-end ltr:justify-start">
          <Button variant="outline" onClick={() => navigate(`/admin/projects/${id}`)}
            className="border-white/20 text-white hover:bg-white/10 gap-2 ltr:flex-row-reverse">
            {t.backToProject} <ChevronLeft className="w-4 h-4" />
          </Button>
        </div>
      </main>

      {/* ── Delete media confirm ── */}
      <AlertDialog open={!!mediaToDelete} onOpenChange={(open) => !open && setMediaToDelete(null)}>
        <AlertDialogContent {...root} className={`${rootClass} bg-gray-950 border-white/10 text-white`}>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white text-start">{t.deleteMediaTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-white/50 text-start">
              {t.deleteMediaWarning}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => mediaToDelete && deleteItem(mediaToDelete)}
              disabled={deleteMut.isPending}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {t.confirmDelete}
            </AlertDialogAction>
            <AlertDialogCancel className="border-white/20 text-white hover:bg-white/10 bg-transparent">
              {t.cancel}
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
