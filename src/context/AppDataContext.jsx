import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { MOCK_EVENTS, MOCK_PLACES } from '../data/mockData'
import { eventsService, placesService } from '../services'
import { normalizeEvent, normalizePlace } from '../utils/normalizeApi'

const AppDataContext = createContext(null)

export function AppDataProvider({ children }) {
  const [places, setPlaces] = useState(MOCK_PLACES)
  const [events, setEvents] = useState(MOCK_EVENTS)
  const [apiConnected, setApiConnected] = useState(false)
  const [loadingPlaces, setLoadingPlaces] = useState(false)

  const [savedPlaceIds, setSavedPlaceIds] = useState(() => {
    try {
      const saved = localStorage.getItem('locora_saved_ids')
      return saved ? JSON.parse(saved) : [1, 2, 4]
    } catch {
      return [1, 2, 4]
    }
  })

  const [tripPlaceIds, setTripPlaceIds] = useState(() => {
    try {
      const saved = localStorage.getItem('locora_trip_ids')
      return saved ? JSON.parse(saved) : [1, 4, 2]
    } catch {
      return [1, 4, 2]
    }
  })

  const [notifications, setNotifications] = useState([])
  const [toasts, setToasts] = useState([])
  const [selectedPlaceId, setSelectedPlaceId] = useState(1)

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3200)
  }, [])

  const refreshPlaces = useCallback(async () => {
    try {
      const res = await placesService.getAll({ per_page: 200 })
      const rawList = Array.isArray(res) ? res : res?.data
      if (Array.isArray(rawList) && rawList.length > 0) {
        const normalized = rawList.map((item, idx) => normalizePlace(item, idx)).filter(Boolean)
        setPlaces(normalized)
        setApiConnected(true)
      }
    } catch {
      // Leave current list untouched on temporary network failure
    }
  }, [])

  // Attempt live Laravel API sync once; fall back gracefully to mock data
  useEffect(() => {
    let active = true
    async function syncFromApi() {
      setLoadingPlaces(true)
      try {
        const res = await placesService.getAll({ per_page: 200 })
        const rawList = Array.isArray(res) ? res : res?.data
        if (active && Array.isArray(rawList) && rawList.length > 0) {
          const normalized = rawList.map((item, idx) => normalizePlace(item, idx)).filter(Boolean)
          setPlaces(normalized)
          setSelectedPlaceId(normalized[0].id)
          setApiConnected(true)
        }
      } catch {
        // Keep clean mock data when Laravel backend isn't running
        if (active) setApiConnected(false)
      } finally {
        if (active) setLoadingPlaces(false)
      }

      try {
        const evRes = await eventsService.getAll()
        const rawEvList = Array.isArray(evRes) ? evRes : evRes?.data
        if (active && Array.isArray(rawEvList) && rawEvList.length > 0) {
          setEvents(rawEvList.map((item, idx) => normalizeEvent(item, idx)).filter(Boolean))
        }
      } catch {
        // Keep mock events
      }
    }
    syncFromApi()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('locora_saved_ids', JSON.stringify(savedPlaceIds))
  }, [savedPlaceIds])

  useEffect(() => {
    localStorage.setItem('locora_trip_ids', JSON.stringify(tripPlaceIds))
  }, [tripPlaceIds])

  const toggleSavePlace = useCallback(
    (id) => {
      setSavedPlaceIds((prev) => {
        const exists = prev.includes(id)
        const next = exists ? prev.filter((item) => item !== id) : [...prev, id]
        notify(exists ? 'Removed from Saved Places' : 'Saved to your Kerala list!', 'success')
        return next
      })
    },
    [notify],
  )

  const toggleTripPlace = useCallback(
    (id) => {
      setTripPlaceIds((prev) => {
        if (prev.includes(id)) {
          notify('Removed destination from Trip Planner', 'info')
          return prev.filter((item) => item !== id)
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
        notifications,
        toasts,
        selectedPlaceId,
        setSelectedPlaceId,
        notify,
        toggleSavePlace,
        toggleTripPlace,
        reorderTripStop,
        clearTrip,
        addSubmittedPlace,
        refreshPlaces,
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
