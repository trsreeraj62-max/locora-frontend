import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { eventsService, placesService } from '../services'
import { useAuth } from './AuthContext'
import { normalizeEvent, normalizePlace } from '../utils/normalizeApi'

const AppDataContext = createContext(null)

export function AppDataProvider({ children }) {
  const { user, isAuthenticated } = useAuth()
  const [places, setPlaces] = useState([])
  const [events, setEvents] = useState([])
  const [apiConnected, setApiConnected] = useState(false)
  const [loadingPlaces, setLoadingPlaces] = useState(true)

  // Saved places start EMPTY — never pre-populate [1, 2, 4] for new accounts.
  const [savedPlaceIds, setSavedPlaceIds] = useState([])

  const [tripPlaceIds, setTripPlaceIds] = useState(() => {
    try {
      const saved = localStorage.getItem('locora_trip_ids')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Named reopenable guest trips (works without registration)
  const [guestTrips, setGuestTrips] = useState(() => {
    try {
      const saved = localStorage.getItem('locora_guest_trips')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  // Global Kerala-wide manual geographic selection
  const [selectedDistrict, setSelectedDistrictState] = useState(() => {
    try {
      return localStorage.getItem('locora_manual_district') || ''
    } catch {
      return ''
    }
  })
  const [selectedLocality, setSelectedLocalityState] = useState(() => {
    try {
      return localStorage.getItem('locora_manual_locality') || ''
    } catch {
      return ''
    }
  })

  const setSelectedDistrict = useCallback((dist) => {
    const clean = dist || ''
    setSelectedDistrictState(clean)
    try {
      if (clean) localStorage.setItem('locora_manual_district', clean)
      else localStorage.removeItem('locora_manual_district')
    } catch {
      // ignore storage errors
    }
  }, [])

  const setSelectedLocality = useCallback((loc) => {
    const clean = loc || ''
    setSelectedLocalityState(clean)
    try {
      if (clean) localStorage.setItem('locora_manual_locality', clean)
      else localStorage.removeItem('locora_manual_locality')
    } catch {
      // ignore storage errors
    }
  }, [])

  const [notifications, setNotifications] = useState([])
  const [toasts, setToasts] = useState([])
  const [selectedPlaceId, setSelectedPlaceId] = useState(null)

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  const refreshPlaces = useCallback(async () => {
    try {
      const res = await placesService.getAll({ per_page: 500 })
      const rawList = Array.isArray(res) ? res : res?.data
      if (Array.isArray(rawList)) {
        const normalized = rawList.map((item, idx) => normalizePlace(item, idx)).filter(Boolean)
        setPlaces(normalized)
        setApiConnected(true)
      }
    } catch {
      // Leave current list untouched on temporary network failure
    }
  }, [])

  const refreshEvents = useCallback(async () => {
    try {
      const evRes = await eventsService.getAll()
      const rawEvList = Array.isArray(evRes) ? evRes : evRes?.data
      if (Array.isArray(rawEvList)) {
        setEvents(rawEvList.map((item, idx) => normalizeEvent(item, idx)).filter(Boolean))
      }
    } catch {
      // Leave current list untouched on temporary network failure
    }
  }, [])

  // Load real database records strictly from Laravel API (never fabricate mock records).
  useEffect(() => {
    let active = true
    async function syncFromApi() {
      setLoadingPlaces(true)
      try {
        const res = await placesService.getAll({ per_page: 500 })
        const rawList = Array.isArray(res) ? res : res?.data
        if (active && Array.isArray(rawList)) {
          const normalized = rawList.map((item, idx) => normalizePlace(item, idx)).filter(Boolean)
          setPlaces(normalized)
          setSelectedPlaceId((prev) => {
            if (prev != null && normalized.some((p) => String(p.id) === String(prev))) return prev
            return normalized[0]?.id ?? null
          })
          // Prune stale trip IDs that no longer exist in the database
          setTripPlaceIds((prev) => {
            if (!Array.isArray(prev) || prev.length === 0) return prev
            const validSet = new Set(normalized.map((p) => String(p.id)))
            return prev.filter((id) => validSet.has(String(id)))
          })
          setApiConnected(true)
        }
      } catch {
        if (active) setApiConnected(false)
      } finally {
        if (active) setLoadingPlaces(false)
      }

      try {
        const evRes = await eventsService.getAll()
        const rawEvList = Array.isArray(evRes) ? evRes : evRes?.data
        if (active && Array.isArray(rawEvList)) {
          setEvents(rawEvList.map((item, idx) => normalizeEvent(item, idx)).filter(Boolean))
        }
      } catch {
        // Keep empty array on error rather than showing fake events
      }
    }
    syncFromApi()
    return () => {
      active = false
    }
  }, [])

  // Sync saved places strictly per authenticated user from MySQL (never leak across accounts).
  useEffect(() => {
    // Clean up legacy shared pre-populated localStorage key
    try {
      localStorage.removeItem('locora_saved_ids')
    } catch {
      // ignore storage errors
    }

    let active = true
    if (!isAuthenticated || !user?.id) {
      const id = setTimeout(() => {
        if (!active) return
        try {
          const guestSaved = localStorage.getItem('locora_guest_saved_ids')
          setSavedPlaceIds(guestSaved ? JSON.parse(guestSaved) : [])
        } catch {
          setSavedPlaceIds([])
        }
      }, 0)
      return () => {
        active = false
        clearTimeout(id)
      }
    }

    placesService
      .getSaved({ per_page: 50 })
      .then((res) => {
        if (!active) return
        const rows = Array.isArray(res?.data) ? res.data : []
        setSavedPlaceIds(rows.map((p) => p.id).filter(Boolean))
      })
      .catch(() => {
        if (active) setSavedPlaceIds([])
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, user?.id])

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      try {
        localStorage.setItem('locora_guest_saved_ids', JSON.stringify(savedPlaceIds))
      } catch {
        // ignore quota errors
      }
    }
  }, [savedPlaceIds, isAuthenticated, user?.id])

  useEffect(() => {
    localStorage.setItem('locora_trip_ids', JSON.stringify(tripPlaceIds))
  }, [tripPlaceIds])

  useEffect(() => {
    try {
      localStorage.setItem('locora_guest_trips', JSON.stringify(guestTrips))
    } catch {
      // ignore quota errors
    }
  }, [guestTrips])

  const saveGuestTrip = useCallback(
    ({ title, startPoint = null, placeIds = tripPlaceIds }) => {
      const cleanTitle = (title || '').trim() || `Kerala Trip (${new Date().toLocaleDateString()})`
      const entry = {
        id: `guest-${Date.now()}`,
        title: cleanTitle,
        startPoint,
        placeIds: [...placeIds],
        savedAt: new Date().toISOString(),
      }
      setGuestTrips((prev) => [entry, ...prev].slice(0, 20))
      notify(`Saved "${cleanTitle}" locally to your browser!`, 'success')
      return entry
    },
    [tripPlaceIds, notify],
  )

  const deleteGuestTrip = useCallback(
    (tripId) => {
      setGuestTrips((prev) => prev.filter((t) => t.id !== tripId))
      notify('Removed saved trip.', 'info')
    },
    [notify],
  )

  const loadGuestTrip = useCallback(
    (trip) => {
      if (!trip) return
      setTripPlaceIds(Array.isArray(trip.placeIds) ? trip.placeIds : [])
      notify(`Loaded "${trip.title}" into Trip Planner.`, 'success')
    },
    [notify],
  )

  const toggleSavePlace = useCallback(
    async (id) => {
      const exists = savedPlaceIds.includes(id)
      setSavedPlaceIds((prev) =>
        exists ? prev.filter((item) => item !== id) : prev.includes(id) ? prev : [...prev, id],
      )

      if (isAuthenticated && user?.id) {
        try {
          if (exists) {
            await placesService.unsave(id)
            notify('Removed from Saved Places', 'success')
          } else {
            await placesService.toggleSave(id)
            notify('Saved to your Kerala list!', 'success')
          }
        } catch {
          // Revert optimistic update if backend rejects (e.g. unverified place)
          setSavedPlaceIds((prev) =>
            exists ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter((item) => item !== id),
          )
          notify('Could not update saved places right now.', 'error')
        }
        return
      }

      notify(exists ? 'Removed from Saved Places' : 'Saved to your Kerala list!', 'success')
    },
    [savedPlaceIds, isAuthenticated, user?.id, notify],
  )

  const toggleTripPlace = useCallback(
    (id) => {
      setTripPlaceIds((prev) => {
        const exists = prev.some((item) => String(item) === String(id))
        if (exists) {
          notify('Removed destination from Trip Planner', 'info')
          return prev.filter((item) => String(item) !== String(id))
        }
        notify('Added destination to Trip Planner!', 'success')
        return [...prev, id]
      })
    },
    [notify],
  )

  const reorderTripStop = useCallback((index, direction) => {
    setTripPlaceIds((prev) => {
      const next = [...prev]
      const target = index + direction
      if (target < 0 || target >= next.length) return prev
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }, [])

  const clearTrip = useCallback(() => {
    setTripPlaceIds([])
    notify('Started a fresh Trip Plan', 'info')
  }, [notify])

  const addSubmittedPlace = useCallback(
    (newPlace) => {
      const created = {
        ...newPlace,
        id: Date.now(),
        slug: newPlace.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        rating: 5.0,
        reviewCount: 0,
        hiddenScore: Math.floor(86 + Math.random() * 11),
        verified: false,
        distanceKm: Number((2 + Math.random() * 14).toFixed(1)),
        openNow: true,
        freeParking: true,
        wheelchairAccessible: false,
        reviews: [],
      }
      setPlaces((prev) => [created, ...prev])
      setSelectedPlaceId(created.id)
      setNotifications((prev) => [
        {
          id: Date.now(),
          title: 'Submission Received',
          message: `"${created.name}" is now awaiting administrator verification.`,
          time: 'Just now',
          unread: true,
          type: 'success',
        },
        ...prev,
      ])
      notify(`"${created.name}" submitted for community review!`, 'success')
      return created
    },
    [notify],
  )

  const verifyPlaceById = useCallback(
    (id, verified = true) => {
      setPlaces((prev) => prev.map((p) => (p.id === id ? { ...p, verified } : p)))
      notify(verified ? 'Place marked as Verified!' : 'Verification removed.', 'success')
    },
    [notify],
  )

  const addReviewToPlace = useCallback(
    (placeId, review) => {
      setPlaces((prev) =>
        prev.map((p) =>
          p.id === placeId
            ? {
                ...p,
                reviewCount: p.reviewCount + 1,
                reviews: [
                  {
                    id: Date.now(),
                    date: 'Just now',
                    badge: 'Community Explorer',
                    ...review,
                  },
                  ...(p.reviews || []),
                ],
              }
            : p,
        ),
      )
      notify('Thank you! Your review has been posted.', 'success')
    },
    [notify],
  )

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
  }, [])

  const clearNotifications = useCallback(() => {
    setNotifications([])
  }, [])

  return (
    <AppDataContext.Provider
      value={{
        places,
        events,
        apiConnected,
        loadingPlaces,
        savedPlaceIds,
        tripPlaceIds,
        guestTrips,
        selectedDistrict,
        selectedLocality,
        setSelectedDistrict,
        setSelectedLocality,
        notifications,
        toasts,
        selectedPlaceId,
        setSelectedPlaceId,
        notify,
        toggleSavePlace,
        toggleTripPlace,
        reorderTripStop,
        clearTrip,
        saveGuestTrip,
        deleteGuestTrip,
        loadGuestTrip,
        addSubmittedPlace,
        refreshPlaces,
        refreshEvents,
        verifyPlaceById,
        addReviewToPlace,
        markAllNotificationsRead,
        clearNotifications,
      }}
    >
      {children}
    </AppDataContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppData() {
  return useContext(AppDataContext)
}
