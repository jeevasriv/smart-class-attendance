import React from 'react';
import './AnalyticsChart.css';

export default function AnalyticsChart({ percent, title, subtitle, color = "#3b82f6" }) {
  const normalizedRadius = 45;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <div className="analytics-card glass-effect">
      <div className="chart-container">
        <svg height="120" width="120">
          <circle
            stroke="rgba(255,255,255,0.05)"
            fill="transparent"
            strokeWidth="10"
            r={normalizedRadius}
            cx="60"
            cy="60"
          />
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth="10"
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx="60"
            cy="60"
          />
        </svg>
        <div className="chart-text">
          <span className="chart-percent" style={{ color }}>{Math.round(percent)}%</span>
        </div>
      </div>
      <div className="analytics-info">
        <h4 className="analytics-title">{title}</h4>
        <p className="analytics-subtitle">{subtitle}</p>
      </div>
    </div>
  );
}
