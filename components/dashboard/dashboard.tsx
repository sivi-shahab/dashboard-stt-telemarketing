"use client"

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/use-auth"
import { Header } from "./header"
import { SearchSection } from "./search-section"
import { TicketTable, BackendTicket } from "./ticket-table"
import { PDFViewer } from "./pdf-viewer"
import { ScorecardTable, ScorecardData } from "./scorecard-table"
import { AuditRetention } from "./audit-retention" // Import komponen baru
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Type definitions
export type { BackendTicket } from "./ticket-table"
type RowWithUrls = BackendTicket & {
  __viewUrl?: string
  __downloadUrl?: string
  pdfUrl?: string
}

// Utils untuk normalisasi URL
function normalizeBase(u: string) {
  let x = (u || "").trim()
  if (x.endsWith(":")) x = x.slice(0, -1)
  while (x.endsWith("/")) x = x.slice(0, -1)
  return x
}

const API_BASE = normalizeBase(process.env.NEXT_PUBLIC_API_URL || "https://dashboard-vctx.bankmega.local")
const X_API_KEY = "zTkQMeKmvq9D59z0NhWczv9o9KrPSfnSs8hLJ0J4r1s";

export function Dashboard() {
  const { user } = useAuth()
  
  // --- STATE TIKET ---
  const [rows, setRows] = useState<RowWithUrls[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedTicket, setSelectedTicket] = useState<RowWithUrls | null>(null)
  const [showPDFViewer, setShowPDFViewer] = useState(false)

  // --- STATE SCORECARD (PAGINATION) ---
  const [scorecardRows, setScorecardRows] = useState<ScorecardData[]>([])
  const [scorecardPage, setScorecardPage] = useState(1)
  const [isLoadingScorecard, setIsLoadingScorecard] = useState(false)
  const [hasMoreScorecards, setHasMoreScorecards] = useState(true)
  const PAGE_SIZE = 10

  // --- STATE AUDIT RETENTION ---
  const [isUploadingAudit, setIsUploadingAudit] = useState(false)
  const [auditLogs, setAuditLogs] = useState<any[]>([])

  // 1. Fungsi Fetch Scorecard (QC Logs) dengan Pagination
  const fetchScorecards = useCallback(async (page: number) => {
    setIsLoadingScorecard(true)
    try {
      const res = await fetch(`${API_BASE}/qc-result-logs?limit=${PAGE_SIZE}&page=${page}`, {
        method: 'GET',
        headers: { "Accept": "application/json" }
      })
      if (!res.ok) throw new Error("Gagal memuat log QC")
      const data = await res.json()
      
      const items = data.items || []
      setScorecardRows(items)
      setHasMoreScorecards(items.length === PAGE_SIZE)
      setScorecardPage(page)
    } catch (e) {
      console.error("Scorecard Fetch Error:", e)
    } finally {
      setIsLoadingScorecard(false)
    }
  }, [])

  // Auto-load hal 1 saat dashboard dibuka
  useEffect(() => {
    fetchScorecards(1)
  }, [fetchScorecards])

  // 2. Fungsi Search Tiket
  const handleSearch = async (ticketId: string) => {
    setIsSearching(true)
    setError(null)
    try {
      const res = await fetch(
        `${API_BASE}/tickets?id=${encodeURIComponent(ticketId)}&limit=25&offset=0`,
        { headers: { accept: "application/json" }, cache: "no-store" }
      )
      if (!res.ok) throw new Error("Gagal mencari tiket");
      const data = await res.json()
      setRows((data.items || []).map((row: any) => ({ ...row })))
    } catch (e) {
      setError("Tiket tidak ditemukan.");
    } finally { setIsSearching(false) }
  }

  // 3. Fungsi View PDF
  const handleViewPDF = async (ticket: RowWithUrls) => {
    const id = ticket.tiket_id || ticket.id;
    if (!id) return;
    setIsSearching(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/view-stream/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers: { 
          "X-API-Key": X_API_KEY,
          "Accept": "application/json"
        }
      });
      if (!res.ok) throw new Error("Gagal memverifikasi akses PDF");
      
      setSelectedTicket({ ...ticket, pdfUrl: res.url });
      setShowPDFViewer(true);
    } catch (e: any) {
      setError(e.message || "Gagal memuat PDF.");
    } finally {
      setIsSearching(false);
    }
  };

  // 4. Fungsi Download PDF
  const handleDownloadPDF = async (ticket: RowWithUrls) => {
    const id = ticket.tiket_id || ticket.id
    if (!id) return
    try {
      const res = await fetch(`${API_BASE}/api/download/${encodeURIComponent(id)}`, {
        headers: { "X-API-Key": X_API_KEY }
      })
      if (res.ok) window.open(res.url, "_blank")
    } catch (e) { console.error(e) }
  }

  // 5. Fungsi Handle Audit Upload (STT Save)
  const handleAuditUpload = async (formData: FormData) => {
    setIsUploadingAudit(true);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/api/v1/speech/stt/save`, {
        method: "POST",
        // Browser otomatis set boundary multipart/form-data
        body: formData
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Endpoint tidak ditemukan atau server error" }));
        throw new Error(err.detail || "Gagal menghubungi server");
      }

      const data = await res.json(); // Mengembalikan JobResponse (job_id)
      
      // Simpan ke state lokal untuk tracking
      setAuditLogs(prev => [{
        job_id: data.job_id,
        status: "accepted",
        created_at: new Date().toISOString(),
        audio_name: formData.get("audio_file") instanceof File 
          ? (formData.get("audio_file") as File).name   
          : "Recording Analysis"
      }, ...prev]);

      alert(`Job Accepted! ID: ${data.job_id}`);
    } catch (e: any) {
      console.error("Upload Error:", e);
      setError(e.message);
    } finally {
      setIsUploadingAudit(false);
    }
  };

  // Tambahkan fungsi ini di dalam Dashboard()
  const handleAuditDownloadPDF = async (fileName: string) => {
  // 1. Hilangkan ekstensi (.mp3, .wav) dari nama file untuk dijadikan ID
  const fileId = fileName.replace(/\.[^/.]+$/, "");
  const expectedPdfName = `${fileId}.pdf`; // Nama file saat didownload user

  try {
    const res = await fetch(`${API_BASE}/api/download/${encodeURIComponent(fileId)}`, {
      method: 'GET',
      headers: { "X-API-Key": X_API_KEY }
    });

    if (!res.ok) {
      throw new Error("File PDF belum siap atau gagal didownload.");
    }

    // 2. Konversi response ke Blob agar browser mengunduhnya sebagai file
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);

    // 3. Buat elemen <a> sementara untuk trigger download otomatis
    const a = document.createElement('a');
    a.href = url;
    a.download = expectedPdfName; // Set nama file yang didownload
    document.body.appendChild(a);
    a.click();
    
    // 4. Cleanup
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);

  } catch (e: any) {
    console.error("Download Error:", e);
    setError(e.message);
    // Hilangkan pesan error setelah 5 detik
    setTimeout(() => setError(null), 5000);
  }
};

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      
      <main className="container mx-auto px-4 py-6 space-y-6">
        <SearchSection onSearch={handleSearch} isSearching={isSearching} />
        
        {error && (
          <div className="p-4 text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <Tabs defaultValue="tickets" className="w-full">
          {/* TabsList diperlebar untuk menampung 3 tab */}
          <TabsList className="grid w-full max-w-[600px] grid-cols-3">
            <TabsTrigger value="tickets">Daftar Tiket</TabsTrigger>
            <TabsTrigger value="scorecards">QC Result Logs</TabsTrigger>
            <TabsTrigger value="audit">Audit Retention</TabsTrigger>
          </TabsList>

          <TabsContent value="tickets" className="mt-4">
            <TicketTable 
              rows={rows} 
              onViewPDF={handleViewPDF} 
              onDownloadPDF={handleDownloadPDF} 
            />
          </TabsContent>

          <TabsContent value="scorecards" className="mt-4">
            <ScorecardTable 
              rows={scorecardRows} 
              isSearching={isLoadingScorecard}
              currentPage={scorecardPage}
              onPageChange={(p) => fetchScorecards(p)}
              hasMore={hasMoreScorecards}
            />
          </TabsContent>
          <TabsContent value="audit" className="mt-4">
            
            {/* Gunakan Grid agar tampilannya berdampingan atau rapi atas-bawah */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              
              {/* WORKSPACE 1 */}
              <AuditRetention 
                apiBase={API_BASE} 
                apiKey={X_API_KEY} 
                workspaceTitle="Audit Worker A" 
              />

              {/* WORKSPACE 2 */}
              <AuditRetention 
                apiBase={API_BASE} 
                apiKey={X_API_KEY} 
                workspaceTitle="Audit Worker B" 
              />

            </div>
            
          </TabsContent>

        </Tabs>
      </main>

      {showPDFViewer && selectedTicket && (
        <PDFViewer 
          ticket={selectedTicket} 
          onClose={() => {
            setShowPDFViewer(false)
            setSelectedTicket(null)
          }} 
        />
      )}
    </div>
  )
}