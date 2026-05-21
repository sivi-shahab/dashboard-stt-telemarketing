// dashboard.tsx (versi diperbaiki - pemisahan fungsi API)
"use client"

import { useState } from "react"
import { useAuth } from "@/hooks/use-auth"
import { Header } from "./header"
import { SearchSection } from "./search-section"
import { TicketTable } from "./ticket-table"
import { PDFViewer } from "./pdf-viewer"

export type BackendTicket = {
  julian_mis_date?: number | null
  id: string
  tiket_id?: string | null
  file_path?: string | null
  campaign?: string | null
  agent_id?: string | null
  status?: string | null
  created_by?: string | null
  created_time?: string | null
  a_number?: string | null
  context?: string | null
}

type RowWithUrls = BackendTicket & {
  __viewUrl?: string
  __downloadUrl?: string
}

function normalizeBase(u: string) {
  let x = (u || "").trim()
  if (x.endsWith(":")) x = x.slice(0, -1)
  while (x.endsWith("/")) x = x.slice(0, -1)
  return x
}

// API Port 8008: untuk data tiket
// const API_TICKETS = normalizeBase(process.env.NEXT_PUBLIC_API_URL || "http://10.158.32.26:8008")
// // API Port 8010: untuk view/download PDF
// const API_FILES = normalizeBase(process.env.NEXT_PUBLIC_API_DB_URL || "http://10.158.32.26:8010")

const API_TICKETS = normalizeBase(process.env.NEXT_PUBLIC_API_URL || "https://dashboard-vctx.bankmega.local")
// API Port 8010: untuk view/download PDF
const API_FILES = normalizeBase(process.env.NEXT_PUBLIC_API_DB_URL || "https://dashboard-vctx.bankmega.local")

const apiTickets = (p: string) => `${API_TICKETS}${p.startsWith("/") ? "" : "/"}${p}`
const apiFiles = (p: string) => `${API_FILES}${p.startsWith("/") ? "" : "/"}${p}`

export function Dashboard() {
  const { user } = useAuth()
  const [rows, setRows] = useState<RowWithUrls[]>([])
  const [showPDFViewer, setShowPDFViewer] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedTicket, setSelectedTicket] = useState<RowWithUrls | null>(null)

  const handleSearch = async (ticketId: string) => {
    setIsSearching(true)
    setError(null)
    
    try {
      // Ambil data tiket dari port 8008
      const res = await fetch(
        apiTickets(`/tickets?id=${encodeURIComponent(ticketId)}&limit=25&offset=0`),
        { 
          headers: { accept: "application/json" }, 
          cache: "no-store" 
        }
      )
      
      if (!res.ok) {
        throw new Error(await res.text().catch(() => `HTTP ${res.status}`))
      }
      
      const data = (await res.json()) as { total: number; items: BackendTicket[] }
      const baseRows = data.items || []

      // Tambahkan URL PDF ke setiap row (tanpa fetch ke port 8010)
      // Port 8010 hanya dipanggil saat user klik View/Download
      const rowsWithUrls: RowWithUrls[] = baseRows.map(row => {
        const id = row.tiket_id || row.id
        return {
          ...row,
          __viewUrl: apiFiles(`/api/view-stream/${encodeURIComponent(id)}`),
          __downloadUrl: apiFiles(`/api/download/${encodeURIComponent(id)}`)
        }
      })

      if (rowsWithUrls.length === 0) {
        setError(`Tidak ada tiket ditemukan untuk ID: ${ticketId}`)
      }
      
      setRows(rowsWithUrls)
    } catch (e) {
      console.error("Error saat search:", e)
      setError("Gagal melakukan pencarian tiket. Silakan coba lagi.")
      setRows([])
    } finally {
      setIsSearching(false)
    }
  }

  const handleViewPDF = (ticket: RowWithUrls) => {
    const id = ticket.tiket_id || ticket.id
    if (!id) {
      console.error("Ticket ID kosong")
      setError("Ticket ID tidak valid")
      return
    }

    // Port 8010 dipanggil langsung saat view
    const viewUrl = apiFiles(`/api/view-stream/${encodeURIComponent(id)}`)
    console.log("[FE] Membuka PDF:", viewUrl)
    
    setSelectedTicket({
      ...ticket,
      __viewUrl: viewUrl
    })
    setShowPDFViewer(true)
  }

  const handleDownloadPDF = (ticket: RowWithUrls) => {
    const id = ticket.tiket_id || ticket.id
    if (!id) {
      console.error("Ticket ID kosong")
      setError("Ticket ID tidak valid")
      return
    }

    // Port 8010 dipanggil langsung saat download
    const downloadUrl = apiFiles(`/api/download/${encodeURIComponent(id)}`)
    console.log("[FE] Downloading PDF:", downloadUrl)
    window.open(downloadUrl, "_blank")
  }

  const handleClosePDFViewer = () => {
    setShowPDFViewer(false)
    setSelectedTicket(null)
  }

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} />
      
      <main className="container mx-auto px-4 py-6 space-y-6">
        <SearchSection 
          onSearch={handleSearch} 
          isSearching={isSearching} 
        />
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
            {error}
          </div>
        )}
        
        <TicketTable 
          rows={rows} 
          onViewPDF={handleViewPDF} 
          onDownloadPDF={handleDownloadPDF} 
        />
      </main>

      {showPDFViewer && selectedTicket && (
        <PDFViewer
          ticket={selectedTicket}
          onClose={handleClosePDFViewer}
        />
      )}
    </div>
  )
}