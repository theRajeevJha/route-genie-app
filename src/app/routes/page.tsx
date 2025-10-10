"use client";

import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import { FaMapMarkerAlt, FaTimes } from "react-icons/fa";
import { createPortal } from "react-dom";

// Dynamic imports for React-Leaflet
const MapContainer = dynamic(() => import("react-leaflet").then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import("react-leaflet").then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import("react-leaflet").then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import("react-leaflet").then(mod => mod.Popup), { ssr: false });
const Polyline = dynamic(() => import("react-leaflet").then(mod => mod.Polyline), { ssr: false });

// Types
type Result = { x: number; y: number; label: string; raw: any };
type Location = { name: string; coords: [number, number]; id: string };

export default function RoutesPage() {
    const [start, setStart] = useState("");
    const [startCoords, setStartCoords] = useState<[number, number] | null>(null);
    const [startSuggestions, setStartSuggestions] = useState<Result[]>([]);
    const startInputRef = useRef<HTMLInputElement>(null);

    const [destInput, setDestInput] = useState("");
    const [destinations, setDestinations] = useState<Location[]>([]);
    const [destSuggestions, setDestSuggestions] = useState<Result[]>([]);
    const destInputRef = useRef<HTMLInputElement>(null);

    const mapRef = useRef<any>(null);
    const providerRef = useRef<any>(null);

    // Leaflet + provider initialization
    useEffect(() => {
        import("leaflet").then(L => {
            const iconDefault = (L.Icon.Default as any);
            iconDefault.mergeOptions({
                iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
                iconUrl: require("leaflet/dist/images/marker-icon.png"),
                shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
            });
        });

        import("leaflet-geosearch").then(mod => {
            providerRef.current = new mod.OpenStreetMapProvider();
        });
    }, []);

    // Dropdown search
    const searchLocation = async (query: string): Promise<Result[]> => {
        if (!providerRef.current || !query) return [];
        const results = await providerRef.current.search({ query });
        return results as Result[];
    };

    const handleStartChange = async (value: string) => {
        setStart(value);
        if (!value) return setStartSuggestions([]);
        const results = await searchLocation(value);
        setStartSuggestions(results);
    };

    const selectStart = (res: Result) => {
        setStart(res.label);
        setStartCoords([res.y, res.x]);
        setStartSuggestions([]);
        if (mapRef.current) mapRef.current.setView([res.y, res.x], 13);
    };

    const handleDestChange = async (value: string) => {
        setDestInput(value);
        if (!value) return setDestSuggestions([]);
        const results = await searchLocation(value);
        setDestSuggestions(results);
    };

    const selectDest = (res: Result) => {
        const newDest: Location = { name: res.label, coords: [res.y, res.x], id: crypto.randomUUID() };
        setDestinations(prev => [...prev, newDest]);
        setDestInput("");
        setDestSuggestions([]);
        if (mapRef.current) mapRef.current.setView([res.y, res.x], 13);
    };

    const removeDestination = (id: string) => setDestinations(destinations.filter(d => d.id !== id));

    const handleOptimize = () => {
        if (!startCoords || destinations.length === 0) {
            alert("Set start and at least one destination");
            return;
        }
        alert("Route optimization triggered (integrate API here)");
    };

    const polylinePositions = startCoords ? [startCoords, ...destinations.map(d => d.coords)] : [];

    return (
        <div className="h-screen w-screen flex flex-col md:flex-row bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 text-white">
            {/* Sidebar */}
            <div className="w-full md:w-1/3 p-4 flex flex-col gap-4 z-50">
                {/* Start */}
                <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-4 shadow-lg flex flex-col gap-2">
                    <label className="text-sm text-white/80">Start</label>

                    <div className="relative">
                        <div className="flex items-center gap-2 bg-white/20 rounded-xl px-3 py-2">
                            <FaMapMarkerAlt className="text-yellow-400" />
                            <input
                                ref={startInputRef}
                                type="text"
                                placeholder="Enter starting point"
                                value={start}
                                onChange={e => handleStartChange(e.target.value)}
                                className="w-full bg-transparent outline-none text-white placeholder-white/60"
                            />
                        </div>

                        {/* Portal-based suggestion dropdown */}
                        {startSuggestions.length > 0 &&
                            createPortal(
                                <ul
                                    style={{
                                        position: "absolute",
                                        top:
                                            (startInputRef.current?.getBoundingClientRect().bottom ?? 0) +
                                            window.scrollY,
                                        left:
                                            startInputRef.current?.getBoundingClientRect().left ?? 0,
                                        width:
                                            startInputRef.current?.getBoundingClientRect().width ?? 300,
                                    }}
                                    className="max-h-48 overflow-y-auto rounded-xl bg-white/90 text-black backdrop-blur-lg shadow-lg z-[99999]"
                                >
                                    {startSuggestions.map(res => (
                                        <li
                                            key={`${res.label}-${res.x}-${res.y}`}
                                            className="px-3 py-2 cursor-pointer hover:bg-yellow-200"
                                            onClick={() => selectStart(res)}
                                        >
                                            {res.label}
                                        </li>
                                    ))}
                                </ul>,
                                document.body
                            )}
                    </div>
                </div>

                {/* Destinations */}
                <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl p-4 shadow-lg flex flex-col gap-2">
                    <label className="text-sm text-white/80">Destinations</label>

                    <div className="relative">
                        <div className="flex gap-2">
                            <input
                                ref={destInputRef}
                                type="text"
                                placeholder="Add destination"
                                value={destInput}
                                onChange={e => handleDestChange(e.target.value)}
                                className="flex-1 bg-white/20 rounded-xl px-3 py-2 text-white placeholder-white/60 outline-none"
                            />
                            <button
                                className="px-3 py-2 bg-yellow-400 text-black rounded-xl shadow hover:bg-yellow-300"
                                onClick={() =>
                                    destInput && selectDest({ label: destInput, x: 0, y: 0, raw: {} })
                                }
                            >
                                Add
                            </button>
                        </div>

                        {destSuggestions.length > 0 && (
                            <ul className="absolute left-0 right-0 top-full mt-2 max-h-48 overflow-y-auto rounded-xl
                                           bg-white/90 text-black backdrop-blur-lg shadow-lg z-[9999]">
                                {destSuggestions.map(res => (
                                    <li
                                        key={`${res.label}-${res.x}-${res.y}`}
                                        className="px-3 py-2 cursor-pointer hover:bg-yellow-200"
                                        onClick={() => selectDest(res)}
                                    >
                                        {res.label}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="flex flex-col gap-2 max-h-40 overflow-y-auto mt-2">
                        {destinations.map(dest => (
                            <div
                                key={dest.id}
                                className="flex items-center justify-between bg-white/20 rounded-xl px-3 py-2 shadow-md"
                            >
                                <div className="flex items-center gap-2">
                                    <FaMapMarkerAlt className="text-red-400" />
                                    <span className="truncate">{dest.name}</span>
                                </div>
                                <button
                                    onClick={() => removeDestination(dest.id)}
                                    className="text-white/70 hover:text-red-400"
                                >
                                    <FaTimes />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <button
                    className="mt-4 px-6 py-3 bg-yellow-400 text-black font-semibold rounded-2xl shadow hover:bg-yellow-300"
                    onClick={handleOptimize}
                >
                    Optimize Route
                </button>
            </div>

            {/* Map */}
            <div className="flex-1 relative z-0">
                <div className="absolute inset-0 p-4">
                    <div className="w-full h-full backdrop-blur-2xl bg-white/5 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                        <MapContainer
                            center={[12.9716, 77.5946]}
                            zoom={13}
                            className="h-full w-full rounded-2xl"
                            ref={mapRef}
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />

                            {startCoords && (
                                <Marker
                                    position={startCoords}
                                    draggable
                                    eventHandlers={{
                                        dragend: (e: any) => {
                                            const pos = e.target.getLatLng();
                                            setStartCoords([pos.lat, pos.lng]);
                                        },
                                    }}
                                >
                                    <Popup>{start}</Popup>
                                </Marker>
                            )}

                            {destinations.map(dest => (
                                <Marker
                                    key={dest.id}
                                    position={dest.coords}
                                    draggable
                                    eventHandlers={{
                                        dragend: (e: any) => {
                                            const pos = e.target.getLatLng();
                                            setDestinations(prev =>
                                                prev.map(d =>
                                                    d.id === dest.id
                                                        ? { ...d, coords: [pos.lat, pos.lng] }
                                                        : d
                                                )
                                            );
                                        },
                                    }}
                                >
                                    <Popup>{dest.name}</Popup>
                                </Marker>
                            ))}

                            {polylinePositions.length > 1 && (
                                <Polyline positions={polylinePositions} color="#ff7e5f" />
                            )}
                        </MapContainer>
                    </div>
                </div>
            </div>
        </div>
    );
}
