"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileAudio, Upload, Download, Loader2, Languages, History, Trash2, RefreshCw } from "lucide-react"

interface AuditRetentionProps {
  apiBase: string
  apiKey: string
  workspaceTitle?: string
}

export function AuditRetention({ apiBase, apiKey, workspaceTitle = "Audit Recording Process" }: AuditRetentionProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [diarization, setDiarization] = useState(false)
  const [language, setLanguage] = useState("id")
  const [isUploading, setIsUploading] = useState(false)
  
  // 1. Inisialisasi State dari LocalStorage agar TAHAN REFRESH
  const [auditLogs, setAuditLogs] = useState<any[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`audit_logs_${workspaceTitle}`)
      if (saved) return JSON.parse(saved)
    }
    return []
  })

  // 2. Simpan ke LocalStorage setiap kali ada perubahan pada auditLogs
  useEffect(() => {
    localStorage.setItem(`audit_logs_${workspaceTitle}`, JSON.stringify(auditLogs))
  }, [auditLogs, workspaceTitle])

  // 3. AUTO POLLING: Cek status ke server setiap 5 detik untuk job yang belum selesai
  useEffect(() => {
    // Cari job yang statusnya masih berjalan
    const activeJobs = auditLogs.filter(
      (log) => log.status === "accepted" || log.status === "pending" || log.status === "processing"
    )

    if (activeJobs.length === 0) return // Berhenti polling jika semua job sudah Selesai/Gagal

    const interval = setInterval(() => {
      activeJobs.forEach(async (job) => {
        try {
          const res = await fetch(`${apiBase}/api/v1/speech/stt/status/${job.job_id}`)
          if (res.ok) {
            const data = await res.json()
            // Update status log jika ada perubahan dari backend
            setAuditLogs(prevLogs => 
              prevLogs.map(l => l.job_id === job.job_id ? { ...l, status: data.status } : l)
            )
          }
        } catch (error) {
          console.error(`Gagal polling status untuk ${job.job_id}`, error)
        }
      })
    }, 5000) // Cek setiap 5 detik

    return () => clearInterval(interval) // Bersihkan interval saat komponen dilepas (unmount)
  }, [auditLogs, apiBase])

  const handleReset = () => {
    setSelectedFile(null)
    setAuditLogs([]) // Ini otomatis akan menghapus LocalStorage juga berkat useEffect di atas
  }

  const handleUploadClick = async () => {
    if (!selectedFile) return
    setIsUploading(true)
    const formData = new FormData()
    formData.append("audio_file", selectedFile)
    formData.append("enable_diarization", String(diarization))
    formData.append("language", language)

    try {
      const res = await fetch(`${apiBase}/api/v1/speech/stt/save`, {
        method: "POST",
        body: formData
      })
      if (!res.ok) throw new Error("Upload gagal")
      const data = await res.json()
      
      // Tambahkan ke state (dan otomatis tersimpan di LocalStorage)
      setAuditLogs(prev => [{
        job_id: data.job_id,
        status: "processing", // Langsung set processing
        created_at: new Date().toISOString(),
        audio_name: selectedFile.name
      }, ...prev])
      
      setSelectedFile(null)
    } catch (e: any) {
      alert(`Error di ${workspaceTitle}: ${e.message}`)
    } finally {
      // isUploading hanya untuk mengunci tombol saat file sedang dikirim
      setIsUploading(false) 
    }
  }

  const handleDownloadPDF = async (fileName: string) => {
    const fileId = fileName.replace(/\.[^/.]+$/, "");
    try {
      const res = await fetch(`${apiBase}/api/download/${encodeURIComponent(fileId)}`, {
        method: 'GET',
        headers: { "X-API-Key": apiKey }
      });
      if (!res.ok) throw new Error("PDF belum siap. Tunggu hingga status COMPLETED.");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      alert(e.message)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-dashed border-2 bg-slate-50/50">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center space-y-6">
            <div className="text-center space-y-2">
              <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto">
                <FileAudio className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-bold text-slate-800">{workspaceTitle}</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-md">
              <div className="flex items-center space-x-2 bg-white p-3 rounded-md border shadow-sm">
                <Checkbox id={`diarization-${workspaceTitle}`} checked={diarization} onCheckedChange={(val) => setDiarization(!!val)} />
                <label htmlFor={`diarization-${workspaceTitle}`} className="text-xs font-medium cursor-pointer">
                  Enable Diarization
                </label>
              </div>
              <div className="flex items-center space-x-2 bg-white p-2 rounded-md border shadow-sm">
                <Languages className="h-4 w-4 text-slate-400 ml-1 shrink-0" />
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="border-0 shadow-none h-8 text-xs">
                    <SelectValue placeholder="Bahasa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="id">Indonesia (id-ID)</SelectItem>
                    <SelectItem value="en">English (en-US)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 w-full max-w-sm">
              <div className="w-full border border-slate-200 rounded-md p-2 flex items-center justify-between bg-white">
                <span className="text-xs text-slate-500 truncate px-2">
                  {selectedFile ? selectedFile.name : "Pilih file audio..."}
                </span>
                <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-xs px-4 py-2 rounded font-medium border transition-colors">
                  Browse
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} />
                </label>
              </div>
              <Button onClick={handleUploadClick} disabled={!selectedFile || isUploading} className="w-full bg-blue-600">
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                {isUploading ? "Mengirim File..." : "Start Analysis"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 border-b mb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              Riwayat {workspaceTitle}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={handleReset} className="text-red-600 hover:text-red-700 hover:bg-red-50 text-xs h-8 px-3 transition-colors">
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
              Clear Workspace
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="text-xs font-semibold">File Name & ID</TableHead>
                  <TableHead className="text-xs font-semibold">Status</TableHead>
                  <TableHead className="text-right text-xs font-semibold">Action</TableHead>
                </TableRow>
              </TableHeader>
              <tbody className="divide-y">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="h-24 text-center text-xs text-muted-foreground">Kosong.</td>
                  </tr>
                ) : (
                  auditLogs.map((log) => {
                    // Deteksi apakah sedang jalan atau sudah selesai untuk styling
                    const isRunning = ["accepted", "pending", "processing"].includes(log.status);
                    
                    return (
                      <TableRow key={log.job_id}>
                        <TableCell>
                          <div className="font-medium text-sm text-slate-800">{log.audio_name}</div>
                          <div className="font-mono text-[10px] text-slate-500">{log.job_id}</div>
                        </TableCell>
                        <TableCell>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase flex w-fit items-center gap-1
                            ${isRunning ? 'bg-blue-100 text-blue-700' : 
                              log.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                          >
                            {isRunning && <Loader2 className="w-3 h-3 animate-spin" />}
                            {log.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleDownloadPDF(log.audio_name)} 
                            disabled={log.status !== "completed"}
                            className="h-8 border-orange-600 text-orange-700 disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5 mr-1" /> PDF
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}