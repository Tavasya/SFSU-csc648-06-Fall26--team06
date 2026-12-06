/**
 * Public interfaces supporting R7.1.
 * @module app/platform/rooms/roomId/3d/page
 */

import { Suspense } from 'react';
import { checkIsHost } from '@/lib/events/is-host';
import RoomPage from './RoomPage';


/**
 * Render the Unity room exploration page and its navigation links.
 * @function Page
 * @memberof module:app/platform/rooms/roomId/3d/page
 * @static
 * @returns {React.ReactElement} Rendered component tree.
 */
export default async function Page( {searchParams}) {
    const { eventId } = await searchParams;   // drop the await on Next 14
    const isHost = eventId ? await checkIsHost(eventId) : false;

    return (
        <Suspense fallback={<p>Loading room…</p>}>
            <RoomPage isHost={isHost} />
        </Suspense>
    );
}
