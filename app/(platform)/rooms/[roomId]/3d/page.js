/**
 * Public interfaces supporting R7.1.
 * @module app/platform/rooms/roomId/3d/page
 */
"use client";

import { Suspense, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';


/**
 * Render the Unity room exploration page and its navigation links.
 * @function Page
 * @memberof module:app/platform/rooms/roomId/3d/page
 * @static
 * @returns {React.ReactElement} Rendered component tree.
 */
export default function Page() {
    return <Suspense fallback={<p>Loading room…</p>}><RoomPage /></Suspense>;
}

function RoomPage() {

    const canvasRef = useRef(null)
    const unityInstanceRef = useRef(null)
    const [roomInfo, setRoomInfo] = useState(null);

    const params = useParams();
    const searchParams = useSearchParams();
    const eventId = searchParams.get('eventId');

    // Load Room Info
    useEffect(() => {
        const fetchRoomInfo = async () => {
            try {
                const response = await fetch(`/api/rooms/${params.roomId}/info`);
                const data = await response.json();
                if (response.ok) {
                    setRoomInfo(data);
                } else {
                    console.error('Failed to fetch room info:', data.error);
                }
            } catch (error) {
                console.error('Error fetching room info:', error);
            }
        };

        fetchRoomInfo();
    }, [params.roomId]);

    // Load Unity WebGL build
    useEffect(() => {
        let instance = null
        let cancelled = false

        const script = document.createElement('script')
        script.src = '/unity/Build/build.loader.js'
        script.async = true

        script.onload = async () => {
            if (cancelled) return
            try {
                const created = await window.createUnityInstance(canvasRef.current, {
                    dataUrl: '/unity/Build/build.data',
                    frameworkUrl: '/unity/Build/build.framework.js',
                    codeUrl: '/unity/Build/build.wasm',
                    streamingAssetsUrl: '/unity/StreamingAssets',
                    companyName: 'Gatoraid',
                    productName: '3D Room Viewer',
                    productVersion: '1.0',
                })
                if (cancelled) {
                    // left the page while loading (reload discards module)
                    window.location.reload()
                    return
                }
                instance = created
                unityInstanceRef.current = created

                created.SendMessage("GLTF Importer", "ImportScan", JSON.stringify({
                    baseAPIUrl: window.location.origin,
                    scanId: params.roomId,
                }))
                
            } catch (err) {
                console.error('Unity failed to load:', err)
            }
        }

        script.onerror = () => console.error('Failed to load Unity loader script')
        document.body.appendChild(script)

        return () => {
            cancelled = true
            if (document.pointerLockElement) document.exitPointerLock()
            if (script.parentNode) script.parentNode.removeChild(script)

            if (instance) {
                instance = null
                window.location.reload()   // hard-load whatever page we navigated to
            }
        }
    }, [params.roomId])


    // UnityPlayer component
    const UnityPlayer = () => (
        <canvas
            id="unity-canvas"
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: 'block', borderRadius: '20px' }}
        />
    );


    // Register the callback with the current room and event.
    useEffect(() => {
    async function SendRSVPToUnity() {
        if (!unityInstanceRef.current) {
            console.error('Unity instance is not ready yet')
            return;
        }

        if (eventId == null) return;

        // Get RSVP data from the API
        const response = await fetch(`/api/rooms/${params.roomId}/${eventId}`);
        if (!response.ok) {
            console.error('Failed to fetch RSVP data:', response.statusText);
            return;
        }
        
        // Send RSVP data to Unity
        const data = await response.json();
        unityInstanceRef.current.SendMessage("RSVP Spawner", "SpawnRSVPs", JSON.stringify(data.body));
    }


    // Expose global functions called by Unity.

        // Navigates to the user's profile page in a new tab.
        window.openUserProfile = function(userInfo) {
            if (eventId == null || userInfo == null) return;

            const [type, userId] = userInfo.split(',');
            if (type == null || userId == null) return;

            if (type == "attendee")
                window.open(`/events/${eventId}/members/${userId}`, '_blank');
            else 
                window.open(`/organizers/${userId}`, '_blank');
        }

        // called when unity finishes rendering 3d room scan
        window.onRSVPReady = function() {
            SendRSVPToUnity().catch((error) => console.error("Could not load attendees:", error))
        }

        return () => {
            // clean up the global function when the component unmounts
            delete window.openUserProfile;
            delete window.onRSVPReady;
        }
    }, [eventId, params.roomId]);

    return (
        <main style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
            <h1>{roomInfo?.room_name || "Room"}</h1>
            <p>3D scan · One featured room per building · Scanned {roomInfo?.scan_date || "N/A"}</p>
            <p>Use the W, A, S, and D keys to navigate the room</p>
            <div style={{ width: '100%', height: '60%', backgroundColor: 'black', aspectRatio: '3/2', borderRadius: '20px' }}>
                {UnityPlayer()}
            </div>
        </main>
    );
}