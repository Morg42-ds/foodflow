import { useEffect, useState } from 'react'
import { ShoppingCart, Plus, Trash2, Check, Package } from 'lucide-react'
import AppShell from '../../components/layout/AppShell'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { track } from '../../lib/analytics'
import type { ShoppingList, ShoppingListItem } from '../../types/database'

const CATEGORIES = ['produce', 'dairy', 'meat', 'pantry', 'frozen', 'bakery', 'beverages', 'other'] as const
type Category = typeof CATEGORIES[number]

const CATEGORY_LABELS: Record<Category, string> = {
  produce: '🥦 Produce', dairy: '🥛 Dairy', meat: '🥩 Meat & Fish',
  pantry: '🥫 Pantry', frozen: '🧊 Frozen', bakery: '🍞 Bakery',
  beverages: '🧃 Beverages', other: '📦 Other',
}

export default function ShoppingPage() {
  const { user } = useAuth()
  const [list, setList] = useState<ShoppingList | null>(null)
  const [items, setItems] = useState<ShoppingListItem[]>([])
  const [newName, setNewName] = useState('')
  const [newCat, setNewCat] = useState<Category>('other')
  const [showAdd, setShowAdd] = useState(false)
  const [adding, setAdding] = useState(false)
  const [completing, setCompleting] = useState(false)

  useEffect(() => { if (user) loadData() }, [user])

  async function loadData() {
    if (!user) return
    let { data: activeList } = await supabase.from('shopping_lists').select('*').eq('user_id', user.id).eq('status', 'active').order('created_at', { ascending: false }).limit(1).single()

    if (!activeList) {
      const { data: newList } = await supabase.from('shopping_lists').insert({ user_id: user.id, name: 'My Shopping List', status: 'active' }).select().single()
      activeList = newList
      if (activeList) track('shopping_list_created', { relatedId: activeList.id })
    }

    setList(activeList)
    if (activeList) {
      const { data: its } = await supabase.from('shopping_list_items').select('*').eq('shopping_list_id', activeList.id).order('category').order('name')
      setItems(its ?? [])
    }
  }

  async function addItem() {
    if (!user || !list || !newName.trim()) return
    setAdding(true)
    await supabase.from('shopping_list_items').insert({
      shopping_list_id: list.id,
      user_id: user.id,
      name: newName.trim(),
      category: newCat,
      source: 'manual',
    })
    setNewName(''); setShowAdd(false)
    setAdding(false)
    loadData()
  }

  async function toggleItem(item: ShoppingListItem) {
    const checked = !item.checked
    await supabase.from('shopping_list_items').update({ checked }).eq('id', item.id)
    if (checked) track('shopping_item_checked', { relatedId: item.id })
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, checked } : i))
  }

  async function removeItem(id: string) {
    await supabase.from('shopping_list_items').delete().eq('id', id)
    setItems(prev => prev.filter(i => i.id !== id))
  }

  async function completeTrip() {
    if (!list || !user) return
    setCompleting(true)
    await supabase.from('shopping_lists').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', list.id)
    track('shopping_trip_completed', { relatedId: list.id })

    const purchased = items.filter(i => i.checked)
    if (purchased.length > 0 && confirm(`Add ${purchased.length} purchased items to your kitchen inventory?`)) {
      await supabase.from('ingredients').insert(
        purchased.map(i => ({ user_id: user.id, name: i.name, quantity: i.quantity, unit: i.unit, status: 'available' as const, source: 'manual' as const }))
      )
    }

    setList(null); setItems([])
    setCompleting(false)
    loadData()
  }

  const grouped = CATEGORIES.reduce((acc, cat) => {
    const catItems = items.filter(i => i.category === cat)
    if (catItems.length > 0) acc[cat] = catItems
    return acc
  }, {} as Partial<Record<Category, ShoppingListItem[]>>)

  const checkedCount = items.filter(i => i.checked).length

  return (
    <AppShell title="Shopping List" headerRight={
      <button onClick={() => setShowAdd(s => !s)} className="w-9 h-9 bg-sage-600 rounded-2xl flex items-center justify-center">
        <Plus className="w-5 h-5 text-white" />
      </button>
    }>
      <div className="space-y-4">
        {showAdd && (
          <div className="bg-white rounded-3xl border border-cream-200 p-4 space-y-3">
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Item name" autoFocus
              className="w-full px-4 py-2.5 rounded-2xl border border-cream-300 focus:outline-none focus:ring-2 focus:ring-sage-400 text-sm bg-cream-50"
              onKeyDown={e => e.key === 'Enter' && addItem()} />
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map(c => (
                <button key={c} onClick={() => setNewCat(c)}
                  className={`px-3 py-1 rounded-xl text-xs font-medium border transition-all ${newCat === c ? 'bg-sage-600 text-white border-sage-600' : 'border-cream-300 text-sage-600'}`}>
                  {CATEGORY_LABELS[c]}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowAdd(false)} className="flex-1 py-2 rounded-2xl border border-cream-300 text-sage-600 text-sm font-medium">Cancel</button>
              <button onClick={addItem} disabled={adding || !newName.trim()} className="flex-1 py-2 bg-sage-600 text-white rounded-2xl text-sm font-semibold disabled:opacity-50">
                {adding ? 'Adding…' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-cream-200 p-6 text-center">
            <ShoppingCart className="w-10 h-10 text-sage-300 mx-auto mb-2" />
            <p className="text-sage-500 text-sm">Your shopping list is empty.</p>
            <p className="text-sage-400 text-xs mt-1">Add items manually or they'll appear from meal recommendations.</p>
          </div>
        ) : (
          <>
            {checkedCount > 0 && (
              <div className="text-sm text-sage-500 text-center">{checkedCount} of {items.length} checked</div>
            )}

            {Object.entries(grouped).map(([cat, catItems]) => (
              <div key={cat}>
                <p className="text-xs font-semibold text-sage-500 mb-2 px-1">{CATEGORY_LABELS[cat as Category]}</p>
                <div className="space-y-1.5">
                  {catItems.map(item => (
                    <div key={item.id} className={`bg-white rounded-2xl border border-cream-200 px-4 py-3 flex items-center gap-3 ${item.checked ? 'opacity-50' : ''}`}>
                      <button onClick={() => toggleItem(item)}
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${item.checked ? 'bg-sage-600 border-sage-600' : 'border-cream-300'}`}>
                        {item.checked && <Check className="w-3.5 h-3.5 text-white" />}
                      </button>
                      <span className={`flex-1 text-sm font-medium ${item.checked ? 'line-through text-sage-400' : 'text-sage-800'}`}>
                        {item.quantity && <span className="font-normal text-sage-500">{item.quantity} </span>}
                        {item.name}
                      </span>
                      <button onClick={() => removeItem(item.id)} className="p-1 text-sage-300 hover:text-red-400 rounded-xl">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <button onClick={completeTrip} disabled={completing || items.length === 0}
              className="w-full flex items-center justify-center gap-2 py-4 bg-sage-600 text-white rounded-3xl font-bold disabled:opacity-60">
              <Package className="w-5 h-5" />
              {completing ? 'Completing…' : 'Complete shopping trip'}
            </button>
          </>
        )}
      </div>
    </AppShell>
  )
}
