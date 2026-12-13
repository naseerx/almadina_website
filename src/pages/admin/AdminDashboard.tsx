import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus, MapPin, Calendar,
  CheckCircle2, Clock, FolderOpen, Link2, MoreVertical,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { listProjects, setProjectPublic, deleteProject } from "@/api/projects";
import { useAdminLang } from "@/hooks/useAdminLang";
import { COMMON, formatDate, showTerm } from "@/lib/adminText";
import "@/styles/urdu-font.css";

const UR = {
  ...COMMON.ur,
  intro: "تمام تعمیراتی پروجیکٹس کا انتظام",
  newProject: "نیا پروجیکٹ",
  totalProjects: "کل پروجیکٹس",
  allProjects: "تمام پروجیکٹس",
  loadFailed: "پروجیکٹس لوڈ نہیں ہو سکے۔",
  noProjects: "ابھی کوئی پروجیکٹ نہیں ہے۔ پہلا پروجیکٹ بنائیں۔",
  stages: "مراحل",
  openProject: "پروجیکٹ کھولیں",
  revokeLink: "عوامی لنک منسوخ کریں",
  shared: "شیئر کیا گیا",
};

const EN: typeof UR = {
  ...COMMON.en,
  intro: "Manage all construction projects",
  newProject: "New project",
  totalProjects: "Total projects",
  allProjects: "All projects",
  loadFailed: "Projects could not be loaded.",
  noProjects: "There are no projects yet. Create the first one.",
  stages: "stages",
  openProject: "Open project",
  revokeLink: "Turn off public link",
  shared: "Shared",
};

const TEXT = { ur: UR, en: EN };

const statusColor = {
  active:    "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  completed: "bg-primary/15 text-primary border-primary/30",
};

const typeColor: Record<string, string> = {
  "تجارتی":  "bg-blue-500/15 text-blue-400 border-blue-500/30",
  "رہائشی": "bg-purple-500/15 text-purple-400 border-purple-500/30",
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { lang, root, rootClass } = useAdminLang();
  const t = TEXT[lang];
  const queryClient = useQueryClient();
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);

  const { data: projects = [], isLoading, isError, error } = useQuery({
    queryKey: ["projects"],
    queryFn: listProjects,
  });

  const togglePublic = useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) =>
      setProjectPublic(id, isPublic),
    onSuccess: (_data, { isPublic }) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success(isPublic ? t.linkCreated : t.linkRevoked);
    },
    onError: () => toast.error(t.changeFailed),
  });

  const deleteProjectMut = useMutation({
    mutationFn: (id: string) => deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setProjectToDelete(null);
      toast.success(t.projectDeleted);
    },
    onError: () => toast.error(t.projectDeleteFailed),
  });

  const active    = projects.filter((p) => p.status === "active").length;
  const completed = projects.filter((p) => p.status === "completed").length;

  return (
    <div {...root} className={`${rootClass} min-h-screen bg-gray-950 text-white`}>
      <AdminSidebar />

      {/* ── Main content ── */}
      <main className="md:ms-60 p-8 pt-20 md:pt-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">{t.dashboard}</h1>
            <p className="text-white/40 text-sm mt-0.5">{t.intro}</p>
          </div>
          <Button
            onClick={() => navigate("/admin/projects/new")}
            className="bg-primary hover:bg-primary/90 text-white gap-2"
          >
            <Plus className="w-4 h-4" />
            {t.newProject}
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: t.totalProjects, value: projects.length, icon: FolderOpen, color: "text-white" },
            { label: t.active,        value: active,           icon: Clock,        color: "text-emerald-400" },
            { label: t.completed,     value: completed,        icon: CheckCircle2, color: "text-primary" },
          ].map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="bg-white/5 border-white/10">
              <CardContent className="p-5 flex items-center gap-4 ltr:max-sm:p-4 ltr:max-sm:gap-2 ltr:max-sm:flex-col ltr:max-sm:items-start">
                <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-xs text-white/40">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Projects list */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-wider ltr:normal-case ltr:tracking-normal mb-4">
            {t.allProjects}
          </h2>

          {isLoading ? (
            <div className="text-center py-20 text-white/30">
              <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
            </div>
          ) : isError ? (
            <div className="text-center py-20 text-red-400">
              <p>{t.loadFailed}</p>
              <p className="text-xs text-red-400/60 mt-1" dir="ltr">{(error as Error)?.message}</p>
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-20 text-white/30">
              <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>{t.noProjects}</p>
            </div>
          ) : (
            projects.map((project) => {
              const progressPct = Math.round((project.stagesCompleted / project.stagesTotal) * 100);
              return (
                <Card
                  key={project.id}
                  className="bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 transition-all cursor-pointer group"
                  onClick={() => navigate(`/admin/projects/${project.id}`)}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4 ltr:flex-row-reverse">
                      {/* Progress */}
                      <div className="flex items-center gap-4 flex-shrink-0">
                        <div className="text-end hidden sm:block">
                          <p className="text-xs text-white/40 mb-1">
                            {project.stagesCompleted}/{project.stagesTotal} {t.stages}
                          </p>
                          <div className="w-28 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full transition-all"
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                          <p className="text-xs text-primary font-semibold mt-1">{progressPct}%</p>
                        </div>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                            <button className="p-1.5 rounded-lg text-white/30 hover:text-white hover:bg-white/10 transition-colors">
                              <MoreVertical className="w-4 h-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-secondary border-white/10 text-white">
                            <DropdownMenuItem
                              className="hover:bg-white/10 cursor-pointer"
                              onClick={(e) => { e.stopPropagation(); navigate(`/admin/projects/${project.id}`); }}
                            >
                              {t.openProject}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="hover:bg-white/10 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                togglePublic.mutate({ id: project.id, isPublic: !project.isPublic });
                              }}
                            >
                              {project.isPublic ? t.revokeLink : t.createLink}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="hover:bg-red-500/10 text-red-400 cursor-pointer"
                              onClick={(e) => { e.stopPropagation(); setProjectToDelete(project.id); }}
                            >
                              {t.deleteProject}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 text-start">
                        <div className="flex items-center justify-end gap-2 flex-wrap mb-1 ltr:flex-row-reverse ltr:flex-wrap-reverse">
                          {project.isPublic && (
                            <span className="text-xs px-2 py-0.5 rounded-full border font-medium bg-yellow-500/15 text-yellow-400 border-yellow-500/30 flex items-center gap-1">
                              <Link2 className="w-3 h-3" /> {t.shared}
                            </span>
                          )}
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${typeColor[project.type] ?? "bg-white/10 text-white/50 border-white/20"}`}>
                            {showTerm(project.type, lang)}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${statusColor[project.status]}`}>
                            {t[project.status]}
                          </span>
                          <h3 className="font-semibold text-white text-base group-hover:text-primary transition-colors">
                            {project.name}
                          </h3>
                        </div>

                        <p className="text-sm text-white/50 mb-1">{project.clientName}</p>

                        <div className="flex items-center justify-end gap-4 text-xs text-white/30 mt-2 flex-wrap ltr:flex-row-reverse ltr:flex-wrap-reverse">
                          <span className="flex items-center gap-1 ltr:flex-row-reverse">
                            {formatDate(project.startDate, lang)}
                            <Calendar className="w-3 h-3" />
                          </span>
                          <span className="flex items-center gap-1 ltr:flex-row-reverse">
                            {project.address}
                            <MapPin className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </main>

      {/* ── Delete project confirm ── */}
      <AlertDialog open={!!projectToDelete} onOpenChange={(open) => !open && setProjectToDelete(null)}>
        <AlertDialogContent {...root} className={`${rootClass} bg-gray-950 border-white/10 text-white`}>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white text-start">{t.deleteProjectTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-white/50 text-start">
              {t.deleteProjectWarning}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => projectToDelete && deleteProjectMut.mutate(projectToDelete)}
              disabled={deleteProjectMut.isPending}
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
