'use client'
import { useState, useEffect, useRef } from 'react'
import {
  Container,
  Typography,
  TextField,
  Button,
  List,
  ListItem,
  IconButton,
  Checkbox,
  Paper,
  Divider,
  Stack,
  useTheme as useMuiTheme,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import AddIcon from '@mui/icons-material/Add'
import RefreshIcon from '@mui/icons-material/Refresh'
import { ShoppingItem } from '@/app/api/shopping-list/data-service'
import { useTheme } from '@/components/ThemeProvider'
import SettingsMenu from '@/components/SettingsMenu'

export default function ShoppingList() {
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [newItemName, setNewItemName] = useState('')
  const [newItemDescription, setNewItemDescription] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)

  // Stav pro editaci položky
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null)
  const [editedName, setEditedName] = useState('')
  const [editedDescription, setEditedDescription] = useState('')

  // Získání tématu z kontextu
  const { mode, toggleTheme } = useTheme()
  const muiTheme = useMuiTheme()

  // Načtení seznamu
  const fetchItems = async () => {
    try {
      const response = await fetch('/api/shopping-list')
      const data = await response.json()
      // Data už jsou seřazená ze serveru, takže jen nastavíme
      setItems(data.items || [])
      setLoading(false)
    } catch (error) {
      console.error('Chyba při načítání položek:', error)
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchItems()

    // Nastavení auto-refresh každých 20 sekund
    const interval = setInterval(() => {
      fetchItems()
    }, 20000)

    setRefreshInterval(interval)

    return () => {
      if (refreshInterval) clearInterval(refreshInterval)
    }
  }, [])

  useEffect(() => {
    if (isAdding && nameInputRef.current) {
      nameInputRef.current.focus()
    }
  }, [isAdding])

  const addItem = async () => {
    if (!newItemName.trim()) return

    try {
      const response = await fetch('/api/shopping-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newItemName,
          quantity: 1, // Defaultní hodnota, už nepoužíváme
          description: newItemDescription,
        }),
      })

      const data = await response.json()
      // Aktualizujeme items s novými seřazenými daty ze serveru
      setItems(data.items || [])

      setNewItemName('')
      setNewItemDescription('')

      if (nameInputRef.current) {
        nameInputRef.current.focus()
      }
    } catch (error) {
      console.error('Chyba při přidávání položky:', error)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      addItem()
    } else if (event.key === 'Escape') {
      setIsAdding(false)
      setNewItemName('')
      setNewItemDescription('')
    }
  }

  const toggleItem = async (id: string, completed: boolean) => {
    try {
      const response = await fetch('/api/shopping-list', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, completed: !completed }),
      })
      const data = await response.json()
      // Aktualizujeme items s novými seřazenými daty ze serveru
      setItems(data.items || [])
    } catch (error) {
      console.error('Chyba při označování položky:', error)
    }
  }

  const deleteItem = async (id: string) => {
    try {
      const response = await fetch(`/api/shopping-list?id=${id}`, {
        method: 'DELETE',
      })
      const data = await response.json()
      // Aktualizujeme items s novými seřazenými daty ze serveru
      if (data.items) {
        setItems(data.items)
      } else {
        // Fallback - znovu načteme data
        fetchItems()
      }
    } catch (error) {
      console.error('Chyba při mazání položky:', error)
    }
  }

  // Funkce pro otevření dialogu editace
  const openEditDialog = (item: ShoppingItem) => {
    setEditingItem(item)
    setEditedName(item.name)
    setEditedDescription(item.description || '')
    setEditDialogOpen(true)
  }

  // Funkce pro uložení změn
  const saveEditedItem = async () => {
    if (!editingItem || !editedName.trim()) return

    try {
      const response = await fetch('/api/shopping-list', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingItem.id,
          name: editedName,
          description: editedDescription,
        }),
      })
      const data = await response.json()
      // Aktualizujeme items s novými seřazenými daty ze serveru
      setItems(data.items || [])
      setEditDialogOpen(false)
    } catch (error) {
      console.error('Chyba při aktualizaci položky:', error)
    }
  }

  const deleteAllItems = async () => {
    try {
      await fetch('/api/shopping-list/clear', {
        method: 'DELETE',
      })
      fetchItems()
    } catch (error) {
      console.error('Chyba při mazání všech položek:', error)
    }
  }

  const deleteCompletedItems = async () => {
    try {
      await fetch('/api/shopping-list/clear-completed', {
        method: 'DELETE',
      })
      fetchItems()
    } catch (error) {
      console.error('Chyba při mazání dokončených položek:', error)
    }
  }

  const refreshList = () => {
    setLoading(true)
    fetchItems()
  }

  const getBackgroundPattern = () => {
    const dotColor = mode === 'dark' ? '444444' : '9C92AC'
    const bgColor = muiTheme.palette.background.default

    return {
      backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23${dotColor}' fill-opacity='0.2' fill-rule='evenodd'%3E%3Ccircle cx='3' cy='3' r='3'/%3E%3Ccircle cx='13' cy='13' r='3'/%3E%3C/g%3E%3C/svg%3E")`,
      backgroundColor: bgColor,
      minHeight: '100vh',
      width: '100%',
      padding: '20px',
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return `${date.getDate()}.${date.getMonth() + 1}.`
  }

  const hasItems = items.length > 0
  const hasCompletedItems = items.some((item) => item.completed)

  return (
    <Stack sx={getBackgroundPattern()}>
      <Stack display="flex" justifyContent="center" alignItems="center" mt={{ xs: 2, sm: 4 }}>
        <Container maxWidth="sm" sx={{ padding: 0 }}>
          <Paper elevation={7} sx={{ p: 2 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h5" component="h1" gutterBottom>
                Nákupní seznam
              </Typography>
              <Stack direction="row" alignItems="center">
                <IconButton onClick={refreshList} color="primary" aria-label="obnovit seznam" sx={{ mr: 1 }}>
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

            {isAdding ? (
              <Stack spacing={2} mb={3}>
                <TextField
                  inputRef={nameInputRef}
                  fullWidth
                  label="Co je potřeba koupit?"
                  variant="outlined"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Např. Mléko"
                  size="small"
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
                      setNewItemName('')
                      setNewItemDescription('')
                    }}
                  >
                    Zrušit
                  </Button>
                  <Button variant="contained" color="primary" onClick={addItem} disabled={!newItemName.trim()}>
                    Přidat položku
                  </Button>
                </Stack>
              </Stack>
            ) : (
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                fullWidth
                onClick={() => setIsAdding(true)}
                sx={{ mb: 3 }}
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
              <List>
                {items.length === 0 ? (
                  <Typography align="center" color="textSecondary" sx={{ py: 3 }}>
                    Seznam je prázdný
                  </Typography>
                ) : (
                  // Nyní používáme items přímo, protože už jsou seřazené ze serveru
                  items.map((item) => (
                    <ListItem
                      key={item.id}
                      divider
                      sx={{ py: 1, px: 1 }}
                      onClick={() => toggleItem(item.id, item.completed)}
                      secondaryAction={
                        <Box>
                          <IconButton
                            edge="end"
                            onClick={(e) => {
                              e.stopPropagation()
                              openEditDialog(item)
                            }}
                            color="primary"
                            sx={{ mr: 1 }}
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            edge="end"
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteItem(item.id)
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
                          toggleItem(item.id, item.completed)
                        }}
                        edge="start"
                      />

                      <Stack direction="row" spacing={1} sx={{ width: '100%', alignItems: 'center' }}>
                        <Box sx={{ flexGrow: 1, maxWidth: 'calc(100% - 80px)' }}>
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

                        <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

                        <Typography
                          variant="caption"
                          sx={{
                            color: 'text.disabled',
                            whiteSpace: 'nowrap',
                            minWidth: '45%',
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
          </Paper>
        </Container>
      </Stack>

      {/* Dialog pro editaci položky */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)}>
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
          <Button onClick={saveEditedItem} color="primary" variant="contained" disabled={!editedName.trim()}>
            Uložit
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}
