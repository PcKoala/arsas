import React from 'react';
import { useArsas } from '../../context/ArsasContext';
import { Tabs } from '../ui';
import { AnprFeedView } from '../views/AnprFeedView';
import { EventLogView } from '../views/EventLogView';

// Temporary: old views inside the new shell; replaced in the Events step.
export const EventsPage: React.FC = () => {
  const { eventsTab, setEventsTab } = useArsas();
  return (
    <div className="flex h-full flex-col">
      <Tabs
        tabs={[
          { id: 'log', label: 'Event Log' },
          { id: 'plates', label: 'Plate Recognition' },
        ]}
        active={eventsTab}
        onChange={setEventsTab}
      />
      <div className="min-h-0 flex-1">{eventsTab === 'log' ? <EventLogView /> : <AnprFeedView />}</div>
    </div>
  );
};
