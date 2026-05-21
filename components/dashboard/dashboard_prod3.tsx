"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/hooks/use-auth"
import { Header } from "./header"
import { SearchSection } from "./search-section"
import { TicketTable } from "./ticket-table"
import { PDFViewer } from "./pdf-viewer"
import { ScorecardTable, ScorecardData } from "./scorecard-table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SearchSectionHistory } from "./search-section-history"
import { HistoryTable } from "./history-table"

export type { BackendTicket } from "./ticket-table"

type RowWithUrls = import("./ticket-table").BackendTicket & {
  __viewUrl?: string
  __downloadUrl?: string
  pdfUrl?: string
}

function normalizeBase(u: string) {
  let x = (u || "").trim()
  if (x.endsWith(":")) x = x.slice(0, -1)
  while (x.endsWith("/")) x = x.slice(0, -1)
  return x
}

const API_TICKETS = normalizeBase(process.env.NEXT_PUBLIC_API_URL || "https://dashboard-vctx.bankmega.local")
const API_FILES = normalizeBase(process.env.NEXT_PUBLIC_API_DB_URL || "https://dashboard-vctx.bankmega.local")

const apiTickets = (p: string) => `${API_TICKETS}${p.startsWith("/") ? "" : "/"}${p}`
const apiFiles = (p: string) => `${API_FILES}${p.startsWith("/") ? "" : "/"}${p}`

// API KEY - PASTIKAN SAMA DENGAN BACKEND
const X_API_KEY = "zTkQMeKmvq9D59z0NhWczv9o9KrPSfnSs8hLJ0J4r1s";

export function Dashboard() {
  const { user } = useAuth()
  const [rows, setRows] = useState<RowWithUrls[]>([])
  const [scorecardRows, setScorecardRows] = useState<ScorecardData[]>([])
  const [showPDFViewer, setShowPDFViewer] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedTicket, setSelectedTicket] = useState<RowWithUrls | null>(null)

  const handleSearch = async (ticketId: string) => {
    setIsSearching(true)
    setError(null)
    try {
      const res = await fetch(
        apiTickets(`/tickets?id=${encodeURIComponent(ticketId)}&limit=25&offset=0`),
        { headers: { accept: "application/json" }, cache: "no-store" }
      )
      if (!res.ok) throw new Error("Gagal mencari tiket");
      const data = await res.json()
      setRows((data.items || []).map((row: any) => ({ ...row })))
    } catch (e) {
      setError("Tiket tidak ditemukan.");
    } finally { setIsSearching(false) }
  }

  // --- FUNGSI VIEW PDF ---
  // const handleViewPDF = async (ticket: RowWithUrls) => {
  //   // TEST LOG
  //   console.log("!!! handleViewPDF TERPANGGIL !!!", ticket);
  //   alert("Fungsi View Berjalan untuk ID: " + (ticket.tiket_id || ticket.id));

  //   const id = ticket.tiket_id || ticket.id
  //   if (!id) return

  //   setIsSearching(true)
  //   try {
  //     const res = await fetch(apiFiles(`/api/view-stream/${encodeURIComponent(id)}`), {
  //       method: 'GET',
  //       headers: { 
  //         "X-API-Key": X_API_KEY,
  //         "Accept": "application/json"
  //       }
  //     })

  //     console.log("Status Fetch:", res.status);

  //     if (!res.ok) {
  //       const err = await res.json();
  //       throw new Error(err.detail || "Akses Ditolak");
  //     }

  //     // res.url adalah Presigned URL S3 hasil redirect
  //     console.log("URL S3 didapat:", res.url);
  //     setSelectedTicket({ ...ticket, pdfUrl: res.url })
  //     setShowPDFViewer(true)
  //   } catch (e: any) {
  //     console.error("Error Detail:", e);
  //     setError(e.message);
  //   } finally { setIsSearching(false) }
  // }

  const handleViewPDF = async (ticket: RowWithUrls) => {
  const id = ticket.tiket_id || ticket.id;
  if (!id) return;

  setIsSearching(true);
  setError(null);

  try {
    // 1. Fetch ke API dengan Header X-API-Key
    const res = await fetch(apiFiles(`/api/view-stream/${encodeURIComponent(id)}`), {
      method: 'GET',
      headers: { 
        "X-API-Key": X_API_KEY,
        "Accept": "application/json"
      }
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({ detail: "Akses ditolak" }));
      throw new Error(errData.detail || "Gagal memverifikasi akses PDF");
    }

    // 2. AMBIL URL HASIL REDIRECT (S3 Presigned URL)
    const s3Url = res.url; 
    console.log("Presigned URL S3 didapat:", s3Url);

    // 3. Simpan ke state agar PDFViewer bisa baca
    setSelectedTicket({ 
      ...ticket, 
      pdfUrl: s3Url 
    });
    setShowPDFViewer(true);

  } catch (e: any) {
    console.error("[FE] View Error:", e);
    setError(e.message || "Gagal memuat PDF.");
  } finally {
    setIsSearching(false);
  }
};

  const handleDownloadPDF = async (ticket: RowWithUrls) => {
    const id = ticket.tiket_id || ticket.id
    if (!id) return
    try {
      const res = await fetch(apiFiles(`/api/download/${encodeURIComponent(id)}`), {
        headers: { "X-API-Key": X_API_KEY }
      })
      if (res.ok) window.open(res.url, "_blank")
    } catch (e) { console.error(e) }
  }

//   return (
//     <div className="min-h-screen bg-background">
//       <Header user={user} />
//       <main className="container mx-auto px-4 py-6 space-y-6">
//         <SearchSection onSearch={handleSearch} isSearching={isSearching} />
//         {error && <div className="p-4 text-red-800 bg-red-50 rounded-lg">{error}</div>}
        
//         {/* PASTIKAN ONVIEWPDF DIPASANG DI SINI */}
//         <TicketTable 
//           rows={rows} 
//           onViewPDF={handleViewPDF} 
//           onDownloadPDF={handleDownloadPDF} 
//         />
//       </main>

//       {showPDFViewer && selectedTicket && (
//         <PDFViewer ticket={selectedTicket} onClose={() => setShowPDFViewer(false)} />
//       )}
//     </div>
//   )
// }

return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      
      <main className="container mx-auto px-4 py-6 space-y-6">
        <SearchSection onSearch={handleSearch} isSearching={isSearching} />
        
        {error && <div className="p-4 text-red-800 bg-red-50 rounded-lg">{error}</div>}

        {/* 🔹 Implementasi Tabs */}
        <Tabs defaultValue="tickets" className="w-full">
          <TabsList className="grid w-full max-w-[400px] grid-cols-2">
            <TabsTrigger value="tickets">Daftar Tiket</TabsTrigger>
            <TabsTrigger value="scorecards">Scorecard</TabsTrigger>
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
              onViewFile={(url) => window.open(url, '_blank')}
            />
          </TabsContent>
        </Tabs>
      </main>

      {showPDFViewer && selectedTicket && (
        <PDFViewer ticket={selectedTicket} onClose={() => setShowPDFViewer(false)} />
      )}
    </div>
  )
}