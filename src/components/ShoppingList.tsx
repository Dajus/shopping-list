'use client'

import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import {
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme as useMuiTheme,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import ListAltIcon from '@mui/icons-material/ListAlt'
import BarChartIcon from '@mui/icons-material/BarChart'
import type { PurchaseHistoryEntry, ShoppingItem } from '@/app/api/shopping-list/data-service'
import type { ShoppingStats as ShoppingStatsData } from '@/lib/shopping-stats'
import { buildSuggestionCandidates, suggestProductNames } from '@/lib/suggest-product-names'
import { useTheme } from '@/components/ThemeProvider'
import SettingsMenu from '@/components/SettingsMenu'
import ShoppingStatsPanel from '@/components/ShoppingStats'

export default function ShoppingList() {
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [purchaseHistory, setPurchaseHistory] = useState<PurchaseHistoryEntry[]>([])
  const [stats, setStats] = useState<ShoppingStatsData | null>(null)
  const [tab, setTab] = useState(0)
  const [newItemName, setNewItemName] = useState('')
  const [newItemDescription, setNewItemDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  /** Aktuální text názvu pro Enter po výběru z našeptávače (state může být v tom samém tahu ještě starý). */
  const newItemNameRef = useRef('')
  const updateNameDraft = (value: string) => {
    newItemNameRef.current = value
    setNewItemName(value)
  }

  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null)
  const [editedName, setEditedName] = useState('')
  const [editedDescription, setEditedDescription] = useState('')

  const { mode, toggleTheme } = useTheme()
  const muiTheme = useMuiTheme()

  const fetchList = useCallback(async () => {
    try {
      const response = await fetch('/api/shopping-list')
      const data = await response.json()
      setItems(data.items || [])
      setPurchaseHistory(data.purchaseHistory ?? [])
      setStats(data.stats ?? null)
      setLoading(false)
    } catch (error) {
      console.error('Chyba při načítání položek:', error)
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchList()
    const interval = setInterval(() => {
      void fetchList()
    }, 20000)
    return () => clearInterval(interval)
  }, [fetchList])

  useEffect(() => {
    if (isAdding && nameInputRef.current) {
      nameInputRef.current.focus()
    }
  }, [isAdding])

  const suggestionCandidates = useMemo(
    () => buildSuggestionCandidates(purchaseHistory, items),
    [purchaseHistory, items],
  )

  const nameSuggestions = useMemo(
    () => suggestProductNames(suggestionCandidates, newItemName, 12),
    [suggestionCandidates, newItemName],
  )

  const addItem = async () => {
    const name = newItemNameRef.current.trim()
    if (!name) return

    try {
      await fetch('/api/shopping-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          quantity: 1,
          description: newItemDescription,
        }),
      })

      updateNameDraft('')
      setNewItemDescription('')

      if (nameInputRef.current) {
        nameInputRef.current.focus()
      }

      void fetchList()
    } catch (error) {
      console.error('Chyba při přidávání položky:', error)
    }
  }

  const reAddFromStats = async (name: string) => {
    try {
      await fetch('/api/shopping-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, quantity: 1, description: '' }),
      })
      void fetchList()
      setTab(0)
    } catch (error) {
      console.error('Chyba při přidávání položky:', error)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<Element>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void addItem()
    } else if (event.key === 'Escape') {
      setIsAdding(false)
      updateNameDraft('')
      setNewItemDescription('')
    }
  }

  const toggleItem = async (id: string, completed: boolean) => {
    try {
      await fetch('/api/shopping-list', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, completed: !completed }),
      })
      void fetchList()
    } catch (error) {
      console.error('Chyba při označování položky:', error)
    }
  }

  const deleteItem = async (id: string) => {
    try {
      await fetch(`/api/shopping-list?id=${id}`, {
        method: 'DELETE',
      })
      void fetchList()
    } catch (error) {
      console.error('Chyba při mazání položky:', error)
    }
  }

  const openEditDialog = (item: ShoppingItem) => {
    setEditingItem(item)
    setEditedName(item.name)
    setEditedDescription(item.description || '')
    setEditDialogOpen(true)
  }

  const saveEditedItem = async () => {
    if (!editingItem || !editedName.trim()) return

    try {
      await fetch('/api/shopping-list', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          name: editedName,
          description: editedDescription,
        }),
      })
      setEditDialogOpen(false)
      void fetchList()
    } catch (error) {
      console.error('Chyba při aktualizaci položky:', error)
    }
  }

  const deleteAllItems = async () => {
    try {
      await fetch('/api/shopping-list/clear', {
        method: 'DELETE',
      })
      void fetchList()
    } catch (error) {
      console.error('Chyba při mazání všech položek:', error)
    }
  }

  const deleteCompletedItems = async () => {
    try {
      await fetch('/api/shopping-list/clear-completed', {
        method: 'DELETE',
      })
      void fetchList()
    } catch (error) {
      console.error('Chyba při mazání dokončených položek:', error)
    }
  }

  const refreshList = () => {
    setLoading(true)
    void fetchList()
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return `${date.getDate()}.${date.getMonth() + 1}.`
  }

  const hasItems = items.length > 0
  const hasCompletedItems = items.some((item) => item.completed)

  const gradient =
    mode === 'dark'
      ? `linear-gradient(165deg, ${muiTheme.palette.background.default} 0%, #0f172a 45%, ${muiTheme.palette.background.default} 100%)`
      : `linear-gradient(165deg, #e0f2fe 0%, ${muiTheme.palette.background.default} 40%, #f8fafc 100%)`

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100%',
        background: gradient,
        py: { xs: 2, sm: 4 },
        px: 2,
      }}
    >
      <Container maxWidth="md" disableGutters>
        <Card
          elevation={0}
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            overflow: 'hidden',
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2} mb={2}>
              <Box>
                <Typography variant="h5" component="h1" gutterBottom sx={{ mb: 0.5 }}>
                  Nákupní seznam
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sdílený seznam a přehled toho, co kupujete nejčastěji
                </Typography>
              </Box>
              <Stack direction="row" alignItems="center">
                <IconButton onClick={refreshList} color="primary" aria-label="obnovit seznam" sx={{ mr: 0.5 }}>
                  <RefreshIcon />
                </IconButton>
                <SettingsMenu
                  mode={mode}
                  toggleTheme={toggleTheme}
                  deleteAllItems={deleteAllItems}
                  deleteCompletedItems={deleteCompletedItems}
                  hasItems={hasItems}
                  hasCompletedItems={hasCompletedItems}
                />
              </Stack>
            </Stack>

            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
              variant="fullWidth"
            >
              <Tab icon={<ListAltIcon />} iconPosition="start" label="Seznam" />
              <Tab icon={<BarChartIcon />} iconPosition="start" label="Statistiky" />
            </Tabs>

            {tab === 0 && (
              <>
                {isAdding ? (
                  <Stack spacing={2} mb={3}>
                    <Autocomplete
                      freeSolo
                      autoHighlight
                      options={nameSuggestions}
                      filterOptions={(opts) => opts}
                      inputValue={newItemName}
                      onInputChange={(_, value, reason) => {
                        if (reason === 'input' || reason === 'clear' || reason === 'reset') {
                          updateNameDraft(value)
                        }
                      }}
                      onChange={(_, value) => {
                        if (typeof value === 'string') {
                          updateNameDraft(value)
                        }
                      }}
                      fullWidth
                      size="small"
                      openOnFocus
                      selectOnFocus
                      clearOnBlur={false}
                      handleHomeEndKeys
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          inputRef={nameInputRef}
                          label="Co je potřeba koupit?"
                          variant="outlined"
                          placeholder="Např. Mléko — našeptávač z historie nákupů"
                          onKeyDown={(e) => {
                            params.inputProps.onKeyDown?.(e as React.KeyboardEvent<HTMLInputElement>)
                            handleKeyDown(e)
                          }}
                        />
                      )}
                    />
                    <TextField
                      fullWidth
                      label="Poznámka (volitelné)"
                      variant="outlined"
                      value={newItemDescription}
                      onChange={(e) => setNewItemDescription(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Např. 2 litry, polotučné"
                      size="small"
                      multiline
                      rows={2}
                    />
                    <Stack direction="row" spacing={2}>
                      <Button
                        variant="outlined"
                        onClick={() => {
                          setIsAdding(false)
                          updateNameDraft('')
                          setNewItemDescription('')
                        }}
                      >
                        Zrušit
                      </Button>
                      <Button variant="contained" color="primary" onClick={() => void addItem()} disabled={!newItemName.trim()}>
                        Přidat položku
                      </Button>
                    </Stack>
                  </Stack>
                ) : (
                  <Button
                    variant="contained"
                    color="primary"
                    size="large"
                    startIcon={<AddIcon sx={{ fontSize: 26 }} />}
                    fullWidth
                    onClick={() => setIsAdding(true)}
                    sx={{
                      mb: 3,
                      py: 1.75,
                      minHeight: 52,
                      fontSize: '1rem',
                      fontWeight: 600,
                      '& .MuiButton-startIcon': { ml: -0.25 },
                    }}
                  >
                    Přidat položku
                  </Button>
                )}

                <Divider sx={{ mb: 2 }} />

                {loading ? (
                  <Typography align="center" sx={{ py: 3 }}>
                    Načítání...
                  </Typography>
                ) : (
                  <List disablePadding>
                    {items.length === 0 ? (
                      <Typography align="center" color="textSecondary" sx={{ py: 3 }}>
                        Seznam je prázdný
                      </Typography>
                    ) : (
                      items.map((item) => (
                        <ListItem
                          key={item.id}
                          divider
                          sx={{
                            py: 1.25,
                            px: 0.5,
                            borderRadius: 2,
                            '&:hover': { bgcolor: 'action.hover' },
                          }}
                          onClick={() => void toggleItem(item.id, item.completed)}
                          secondaryAction={
                            <Box>
                              <IconButton
                                edge="end"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  openEditDialog(item)
                                }}
                                color="primary"
                                sx={{ mr: 0.5 }}
                              >
                                <EditIcon />
                              </IconButton>
                              <IconButton
                                edge="end"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  void deleteItem(item.id)
                                }}
                                color="error"
                              >
                                <DeleteIcon />
                              </IconButton>
                            </Box>
                          }
                        >
                          <Checkbox
                            checked={item.completed || false}
                            onChange={(e) => {
                              e.stopPropagation()
                              void toggleItem(item.id, item.completed)
                            }}
                            edge="start"
                          />

                          <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'center' }}>
                            <Box sx={{ flexGrow: 1, maxWidth: 'calc(100% - 88px)' }}>
                              <Typography
                                variant="body1"
                                sx={{
                                  textDecoration: item.completed ? 'line-through' : 'none',
                                  color: item.completed ? 'text.secondary' : 'text.primary',
                                }}
                              >
                                {item.name} {item.quantity > 1 ? `(${item.quantity}x)` : ''}
                              </Typography>

                              {item.description && (
                                <Typography
                                  variant="body2"
                                  sx={{
                                    textDecoration: item.completed ? 'line-through' : 'none',
                                    color: item.completed ? 'text.disabled' : 'text.secondary',
                                  }}
                                >
                                  {item.description}
                                </Typography>
                              )}
                            </Box>

                            <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

                            <Typography
                              variant="caption"
                              sx={{
                                color: 'text.disabled',
                                whiteSpace: 'nowrap',
                                minWidth: '42%',
                                textAlign: 'left',
                              }}
                              suppressHydrationWarning
                            >
                              {formatDate(item.createdAt)}
                            </Typography>
                          </Stack>
                        </ListItem>
                      ))
                    )}
                  </List>
                )}
              </>
            )}

            {tab === 1 && <ShoppingStatsPanel stats={stats} onReAdd={(name) => void reAddFromStats(name)} />}
          </CardContent>
        </Card>
      </Container>

      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Upravit položku</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Název"
            type="text"
            fullWidth
            value={editedName}
            onChange={(e) => setEditedName(e.target.value)}
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            margin="dense"
            label="Poznámka (volitelné)"
            type="text"
            fullWidth
            value={editedDescription}
            onChange={(e) => setEditedDescription(e.target.value)}
            multiline
            rows={3}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)} color="primary">
            Zrušit
          </Button>
          <Button onClick={() => void saveEditedItem()} color="primary" variant="contained" disabled={!editedName.trim()}>
            Uložit
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
