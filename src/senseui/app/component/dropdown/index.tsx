"use client"
import { initDropdowns } from "flowbite";
import { useEffect, useState } from "react";

export default function Dropdown(
    { items, getItemKey, getItemName, selected, onItemChange }:
        { items: any[], getItemKey: ((item: any) => string), getItemName: ((item: any) => string), selected: string[], onItemChange: (item: any, isSelected: boolean) => void }) {

    const [search, setSearch] = useState('');

    useEffect(() => {
        initDropdowns();
    }, []);

    const lowerSearch = search.toLowerCase();
    const augmentedItems = items
        .filter(item => !search || getItemName(item).toLowerCase().indexOf(lowerSearch) >= 0)
        .map(item => ({ ...item, selected: selected.some(select => select === getItemKey(item)) }));
    const selectedNames = augmentedItems.filter(item => item.selected).map(item => item.name).join(', ').trim();
    const placeholder = selectedNames.length > 25 ? selectedNames.substring(0, 25) + '...' : selectedNames;

    return (
        <div>
            <div className="group relative w-full sm:w-64">
                <button id="dropdownSearchButton" data-dropdown-toggle="dropdownSearch" aria-describedby="tip-info" data-dropdown-placement="bottom" className="relative z-10 text-gray-400 inline-flex justify-between items-center w-full rounded-md border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm placeholder-gray-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 sm:w-64" type="button">
                    {placeholder ? placeholder : "Select categories"}
                    <svg className="w-4 h-4 ms-1.5 -me-0.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m19 9-7 7-7-7" /></svg>
                </button>
                {placeholder && (
                    <span id="tip-info" role="tooltip" className="pointer-events-none invisible absolute bottom-full left-1/2 mb-2 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-gray-900 px-2.5 py-1 text-xs text-white opacity-0 transition group-hover:visible group-hover:opacity-100">
                        {selectedNames}
                    </span>
                )}
            </div>
            <div id="dropdownSearch" className="z-100 hidden bg-neutral-primary-medium border border-default-medium rounded-base shadow-lg w-54">
                <div className="bg-neutral-primary-medium border-b border-default-medium p-2 rounded-t-base">
                    <label htmlFor="search" className="sr-only">Search</label>
                    <input
                        type="text"
                        id="search"
                        className="bg-neutral-secondary-strong border border-default-strong text-heading text-sm rounded focus:ring-brand focus:border-brand block w-full px-2.5 py-2 shadow-xs placeholder:text-body"
                        placeholder="Search for categories"
                        required
                        autoComplete="off"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <ul className="h-48 p-2 text-sm text-body font-medium overflow-y-auto" aria-labelledby="dropdownSearchButton">
                    {
                        augmentedItems.map(item => (
                            <li key={getItemKey(item)} className="w-full flex items-center p-2 hover:bg-neutral-tertiary-medium hover:text-heading rounded">
                                <label className="w-full flex items-center justify-between">
                                    <div className="inline-flex items-center font-medium">
                                        {getItemName(item)}
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={item.selected}
                                        className="w-4 h-4 border border-default-strong rounded-xs bg-neutral-secondary-strong focus:ring-2 focus:ring-brand-soft"
                                        onChange={() => onItemChange(item, !item.selected)}
                                    />
                                </label>
                            </li>
                        ))
                    }
                </ul>
            </div>
        </div >
    );
}