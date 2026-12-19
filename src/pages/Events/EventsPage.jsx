import EventSection from '../../components/EventSection'
import { useAppData } from '../../context/AppDataContext'

export default function EventsPage() {
  const { events } = useAppData()
  return (
    <div style={{ paddingTop: 12 }}>
      <EventSection events={events} />
    </div>
  )
}
