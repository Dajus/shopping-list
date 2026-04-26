'use client'

import { Box, Typography } from '@mui/material'

type Props = {
  /** např. "v0.0.2" z package.json */
  version: string
}

export default function AppFooter({ version }: Props) {
  return (
    <Box component="footer" sx={{ py: 2, px: 2, textAlign: 'center' }}>
      <Typography variant="caption" color="text.secondary" component="p" sx={{ m: 0 }}>
        DM – {version}
      </Typography>
    </Box>
  )
}
