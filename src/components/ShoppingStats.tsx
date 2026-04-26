'use client'

import {
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import type { ShoppingStats as ShoppingStatsType } from '@/lib/shopping-stats'

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'short', year: 'numeric' })
}

type Props = {
  stats: ShoppingStatsType | null
  onReAdd: (name: string) => void
}

export default function ShoppingStats({ stats, onReAdd }: Props) {
  if (!stats) {
    return (
      <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
        Statistiky se načítají…
      </Typography>
    )
  }

  const hasHistory = stats.topProducts.length > 0 || stats.notPurchasedRecently.length > 0

  if (!hasHistory) {
    return (
      <Stack spacing={1} sx={{ py: 3, px: 1 }}>
        <Typography variant="subtitle1" fontWeight={600}>
          Zatím žádná historie
        </Typography>
        <Typography color="text.secondary" variant="body2">
          Jakmile označíte položky jako hotové, uvidíte tu nejčastější zboží a produkty, které jste dlouho
          nekoupili (nad 30 dní a nejsou na aktuálním seznamu).
        </Typography>
      </Stack>
    )
  }

  return (
    <Stack spacing={3} sx={{ py: 1 }}>
      <Paper variant="outlined" sx={{ p: 0, overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={600}>
            Nejčastěji kupované
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Podle počtu dokončených nákupů (seskupeno podle názvu)
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Produkt</TableCell>
                <TableCell align="right">Krát</TableCell>
                <TableCell align="right">Naposledy</TableCell>
                <TableCell align="right" width={120} />
              </TableRow>
            </TableHead>
            <TableBody>
              {stats.topProducts.map((row, index) => (
                <TableRow key={`${row.displayName}-${index}`} hover>
                  <TableCell>{row.displayName}</TableCell>
                  <TableCell align="right">{row.count}</TableCell>
                  <TableCell align="right">{formatDate(row.lastPurchasedAt)}</TableCell>
                  <TableCell align="right">
                    <Button size="small" variant="outlined" onClick={() => onReAdd(row.displayName)}>
                      Znovu
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Paper variant="outlined" sx={{ p: 0, overflow: 'hidden' }}>
        <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle1" fontWeight={600}>
            Dlouho nekoupené
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Poslední nákup před více než 30 dny a položka není na otevřeném seznamu
          </Typography>
        </Box>
        {stats.notPurchasedRecently.length === 0 ? (
          <Typography color="text.secondary" sx={{ px: 2, py: 2 }} variant="body2">
            Žádné takové produkty — buď ještě nemáte historii, nebo máte vše důležité znovu na seznamu.
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Produkt</TableCell>
                  <TableCell align="right">Naposledy</TableCell>
                  <TableCell align="right" width={120} />
                </TableRow>
              </TableHead>
              <TableBody>
                {stats.notPurchasedRecently.map((row, index) => (
                  <TableRow key={`${row.name}-${index}`} hover>
                    <TableCell>{row.name}</TableCell>
                    <TableCell align="right">{formatDate(row.lastPurchasedAt)}</TableCell>
                    <TableCell align="right">
                      <Button size="small" variant="outlined" onClick={() => onReAdd(row.name)}>
                        Přidat
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Stack>
  )
}
