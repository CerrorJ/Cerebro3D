/**
 * 控制台日志面板（支持按级别过滤与关键词筛选）
 */

import React, { useState, useMemo } from 'react';
import { Input } from 'antd';
import { SearchOutlined, ClearOutlined } from '@ant-design/icons';
import type { LogEntry, ConsolePanelProps } from './types';

const ConsolePanel: React.FC<ConsolePanelProps & { onClearLogs?: () => void }> = ({
  logs = [],
  logLevel = 'all',
  onClearLogs,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | 'info' | 'warn' | 'error'>(logLevel);
  const [query, setQuery] = useState('');

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      const matchLevel = levelFilter === 'all' || log.level === levelFilter;
      const matchQuery = !q || log.message.toLowerCase().includes(q);
      return matchLevel && matchQuery;
    });
  }, [logs, levelFilter, query]);

  return (
    <div className="studio-console">
      <div className="studio-console__toolbar">
        <div className="console-levels">
          {(['all', 'info', 'warn', 'error'] as const).map((lvl) => (
            <button
              key={lvl}
              className={`console-level-btn ${levelFilter === lvl ? 'is-active' : ''}`}
              onClick={() => setLevelFilter(lvl)}
            >
              {lvl === 'all' ? '全部' : lvl.toUpperCase()}
            </button>
          ))}
        </div>
        <div className="console-right">
          <Input
            size="small"
            className="console-search"
            prefix={<SearchOutlined />}
            placeholder="过滤日志..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            allowClear
          />
          {onClearLogs && (
            <button className="console-clear-btn" onClick={onClearLogs} title="清空日志">
              <ClearOutlined />
            </button>
          )}
        </div>
      </div>

      <div className="studio-console__logs">
        {filteredLogs.length === 0 ? (
          <div className="console-empty">暂无匹配的控制台输出</div>
        ) : (
          filteredLogs.map((log: LogEntry, index: number) => (
            <div key={index} className={`console-row level-${log.level}`}>
              <span className="log-time tabular-nums">{log.time}</span>
              <span className="log-badge">{log.level.toUpperCase()}</span>
              <span className="log-msg">{log.message}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ConsolePanel;
