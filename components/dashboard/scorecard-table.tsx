"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Download, FileSpreadsheet, History, ChevronLeft, ChevronRight } from "lucide-react"

export type ScorecardData = {
  create_at: string;
  tanggal_data: string;
  nama_file: string;
  url_file: string;
}

interface ScorecardTableProps {
  rows: ScorecardData[]
  isSearching?: boolean
  currentPage: number
  onPageChange: (newPage: number) => void
  hasMore: boolean
}

export function ScorecardTable({ rows, isSearching, currentPage, onPageChange, hasMore }: ScorecardTableProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const formatDate = (dateStr: string) => {
    if (!dateStr || !mounted) return "---"
    const date = new Date(dateStr)
    return isNaN(date.getTime()) ? dateStr : date.toLocaleString("id-ID", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    })
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg font-bold">
          <History className="h-5 w-5 text-blue-600" />
          QC Result Logs
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="w-[180px]">Waktu Generate</TableHead>
                  <TableHead className="w-[140px]">Tanggal Data</TableHead>
                  <TableHead>Nama File Excel</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isSearching ? (
                  <TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground animate-pulse">Memuat data...</TableCell></TableRow>
                ) : rows.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">Tidak ada log ditemukan.</TableCell></TableRow>
                ) : (
                  rows.map((row) => (
                    <TableRow key={row.nama_file} className="hover:bg-slate-50">
                      <TableCell className="font-mono text-[11px]">{formatDate(row.create_at)}</TableCell>
                      <TableCell className="text-sm">{row.tanggal_data}</TableCell>
                      <TableCell className="max-w-[300px]">
                        <div className="flex items-center gap-2 truncate" title={row.nama_file}>
                          <FileSpreadsheet className="h-4 w-4 text-green-600 shrink-0" />
                          <span className="truncate text-sm">{row.nama_file}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" className="h-8 border-green-600 text-green-700 hover:bg-green-50" asChild>
                          <a href={`${process.env.NEXT_PUBLIC_API_URL}/qc-result-logs/download?nama_file=${encodeURIComponent(row.nama_file)}`}
                              download={row.nama_file}>
                            <Download className="h-3.5 w-3.5 mr-1" /> Download
                          </a>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* --- PAGINATION CONTROLS --- */}
        <div className="flex items-center justify-between mt-4">
          <p className="text-xs text-muted-foreground">Halaman {currentPage}</p>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1 || isSearching}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={!hasMore || isSearching}
            >
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}