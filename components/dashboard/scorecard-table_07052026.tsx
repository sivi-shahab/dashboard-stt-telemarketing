"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Download, FileSpreadsheet, History } from "lucide-react"

export type ScorecardData = {
  create_at: string;     // Sesuai JSON: "2026-04-07T09:15:03.588872"
  tanggal_data: string;  // Sesuai JSON: "2026-04-06"
  nama_file: string;     // Sesuai JSON: "20260407091501_error_code.xlsx"
  url_file: string;      // Sesuai JSON: URL n8n webhook
}

interface ScorecardTableProps {
  rows: ScorecardData[]
  isSearching?: boolean
}

export function ScorecardTable({ rows, isSearching }: ScorecardTableProps) {
  
  const formatDate = (dateStr: string) => {
    if (!dateStr) return "-"
    const date = new Date(dateStr)
    return isNaN(date.getTime()) 
      ? dateStr 
      : date.toLocaleString("id-ID", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5 text-blue-600" />
          QC Result Logs ({rows.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Waktu Generate (create_at)</TableHead>
                <TableHead>Tanggal Data</TableHead>
                <TableHead>Nama File Excel</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    {isSearching ? "Sedang memuat data..." : "Tidak ada log QC ditemukan."}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, idx) => (
                  <TableRow key={idx} className="hover:bg-muted/50">
                    <TableCell className="whitespace-nowrap font-mono text-xs">
                      {formatDate(row.create_at)}
                    </TableCell>
                    <TableCell>{row.tanggal_data}</TableCell>
                    <TableCell className="max-w-[400px] truncate font-medium" title={row.nama_file}>
                      <div className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4 text-green-600" />
                        {row.nama_file}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="border-green-600 text-green-700 hover:bg-green-50"
                        asChild
                      >
                        <a 
                          href={row.url_file} 
                          download={row.nama_file}
                          target="_self"
                        >
                          <Download className="h-4 w-4 mr-1" /> Download
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  )
}