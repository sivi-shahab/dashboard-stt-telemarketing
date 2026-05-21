"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { X, Download, FileText, Calendar, User, ExternalLink } from "lucide-react"

export function PDFViewer({ ticket, onClose }: { ticket: any, onClose: () => void }) {
  const [isLoading, setIsLoading] = useState(true)
  
  // Ambil URL S3 yang dikirim dari Dashboard
  const pdfUrl = ticket.pdfUrl

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
      <div className="bg-background rounded-lg shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden border border-border">
        
        {/* Header Toolbar */}
        <div className="flex items-center justify-between p-4 border-b bg-card">
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-lg">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold leading-none">PDF Viewer</h2>
              <p className="text-xs text-muted-foreground mt-1">ID: {ticket.tiket_id || ticket.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => window.open(pdfUrl, "_blank")}>
              <ExternalLink className="h-4 w-4 mr-2" />
              Tab Baru
            </Button>
            <Button variant="default" size="sm" onClick={() => window.open(pdfUrl, "_blank")}>
              <Download className="h-4 w-4 mr-2" />
              Unduh
            </Button>
            <div className="w-px h-6 bg-border mx-1" />
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar Detail */}
          <div className="w-72 border-r border-border bg-muted/30 p-4 overflow-y-auto hidden md:block">
            <Card className="border-none shadow-none bg-transparent">
              <CardHeader className="px-0 pt-0 pb-3">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Detail Tiket</CardTitle>
              </CardHeader>
              <CardContent className="px-0 space-y-5 text-sm">
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Nomor Tiket</label>
                  <p className="font-medium mt-1">{ticket.tiket_id || ticket.id}</p>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Judul</label>
                  <p className="mt-1 leading-snug">{ticket.title || "No Title"}</p>
                </div>
                <div className="pt-2 border-t border-border/50 space-y-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString("id-ID") : "-"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span>{ticket.assignee || "Unassigned"}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Iframe Area */}
          <div className="flex-1 bg-gray-200/50 relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/60 z-10">
                <div className="flex flex-col items-center gap-2">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                  <p className="text-sm font-medium">Menarik data dari S3...</p>
                </div>
              </div>
            )}

            {pdfUrl ? (
              <iframe
                src={pdfUrl}
                className="w-full h-full border-0"
                title={`PDF-${ticket.id}`}
                onLoad={() => setIsLoading(false)}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                URL Dokumen tidak ditemukan.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}