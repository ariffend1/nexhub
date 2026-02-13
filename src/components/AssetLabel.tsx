import React, { forwardRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'

interface AssetLabelProps {
    asset: {
        name: string
        serialNumber: string
        type: string
        location: string
    }
    mode: 'NIIMBOT_15x30' | 'NIIMBOT_CABLE' | 'DESKTOP_50x30'
}

export const AssetLabel = forwardRef<HTMLDivElement, AssetLabelProps>(({ asset, mode }, ref) => {
    // 1mm approx 3.78px for screen (96 DPI)
    // But for high-res PNG generation (download), we might scale up.
    // CSS dimensions here are for "preview" or logical layout.

    if (mode === 'NIIMBOT_15x30') {
        // 15mm x 30mm
        // Landscape. QR Left, Text Right.
        return (
            <div
                ref={ref}
                style={{
                    width: '30mm',
                    height: '15mm',
                    backgroundColor: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '1mm',
                    boxSizing: 'border-box',
                    overflow: 'hidden' // Clip content
                }}
            >
                <div style={{ marginRight: '1mm', flexShrink: 0 }}>
                    <QRCodeSVG value={asset.serialNumber} size={45} level="M" />
                </div>
                <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <p style={{ fontSize: '7px', fontWeight: 'bold', lineHeight: '1.1', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {asset.name.substring(0, 12)}
                    </p>
                    <p style={{ fontSize: '6px', margin: 0, fontFamily: 'monospace' }}>
                        {asset.serialNumber}
                    </p>
                </div>
            </div>
        )
    }

    if (mode === 'NIIMBOT_CABLE') {
        // Cable Label (T-Type)
        // Usually 12.5mm x 109mm total (but printable area is split).
        // Let's assume a generic long strip where we repeat info or center it.
        // For simplicity: 12.5mm height, 40mm width (printable part).
        return (
            <div
                ref={ref}
                style={{
                    width: '40mm',
                    height: '12.5mm',
                    backgroundColor: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                    padding: '1mm',
                    boxSizing: 'border-box'
                }}
            >
                <QRCodeSVG value={asset.serialNumber} size={35} level="M" />
                <div style={{ marginLeft: '2mm' }}>
                    <p style={{ fontSize: '8px', fontWeight: 'bold', margin: 0 }}>{asset.serialNumber}</p>
                    <p style={{ fontSize: '6px', margin: 0 }}>{asset.name}</p>
                </div>
            </div>
        )
    }

    if (mode === 'DESKTOP_50x30') {
        // 50mm x 30mm (Standard Desktop Thermal)
        return (
            <div
                ref={ref}
                style={{
                    width: '50mm',
                    height: '30mm',
                    backgroundColor: 'white',
                    border: '1px solid #ddd', // Border for preview, removed in print styles usually
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '2mm',
                    boxSizing: 'border-box',
                    fontFamily: 'Arial, sans-serif'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'flex-start', height: '100%' }}>
                    <div style={{ marginRight: '3mm' }}>
                        <QRCodeSVG value={asset.serialNumber} size={80} level="M" />
                    </div>
                    <div style={{ flex: 1 }}>
                        <p style={{ fontSize: '10px', fontWeight: 'bold', marginBottom: '2px', lineHeight: '1.2' }}>
                            {asset.name}
                        </p>
                        <p style={{ fontSize: '8px', color: '#333', marginBottom: '4px' }}>
                            {asset.type}
                        </p>
                        <p style={{ fontSize: '9px', fontFamily: 'monospace', fontWeight: 'bold' }}>
                            {asset.serialNumber}
                        </p>
                        <p style={{ fontSize: '7px', marginTop: 'auto' }}>
                            {asset.location}
                        </p>
                    </div>
                </div>
            </div>
        )
    }

    return null
})

AssetLabel.displayName = 'AssetLabel'
