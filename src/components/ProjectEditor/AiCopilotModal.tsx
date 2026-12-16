/**
 * AI 自然语言场景助手弹窗（AiCopilotModal）
 * 支持离线即用自然语言造景 + 可选接入自定义 OpenAI 兼容大模型 API
 */

import React, { useState } from 'react';
import { Button, Collapse, Input, Modal, Switch, Tag } from 'antd';
import { RobotOutlined, SendOutlined, SettingOutlined, ThunderboltOutlined } from '@ant-design/icons';
import {
  AI_PROMPT_SUGGESTIONS,
  loadAiLlmConfig,
  saveAiLlmConfig,
  resolveAiSceneActions,
  type AiLlmConfig,
  type AiSceneAction,
} from '@/services/aiSceneCopilot';

export interface AiCopilotModalProps {
  open: boolean;
  onClose: () => void;
  onExecuteActions: (actions: AiSceneAction[]) => string[];
}

export const AiCopilotModal: React.FC<AiCopilotModalProps> = ({
  open,
  onClose,
  onExecuteActions,
}) => {
  const [prompt, setPrompt] = useState('');
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<{ prompt: string; engine: string; results: string[] }[]>([]);
  const [llmConfig, setLlmConfig] = useState<AiLlmConfig>(() => loadAiLlmConfig());

  const handleRun = async (inputText?: string) => {
    const query = (inputText ?? prompt).trim();
    if (!query || running) return;
    setRunning(true);
    try {
      const { actions, summary, engine } = await resolveAiSceneActions(query, llmConfig);
      const executed = actions.length > 0 ? onExecuteActions(actions) : [summary];
      setLogs((prev) => [
        {
          prompt: query,
          engine: engine === 'llm' ? `LLM (${llmConfig.model})` : '内置离线引擎',
          results: executed,
        },
        ...prev.slice(0, 7),
      ]);
      if (!inputText) setPrompt('');
    } finally {
      setRunning(false);
    }
  };

  const updateLlm = (patch: Partial<AiLlmConfig>) => {
    const next = { ...llmConfig, ...patch };
    setLlmConfig(next);
    saveAiLlmConfig(next);
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <RobotOutlined style={{ color: '#3b82f6' }} />
          <span>AI 自然语言场景助手</span>
          <Tag color={llmConfig.enabled && llmConfig.apiKey ? 'blue' : 'default'} style={{ fontSize: 10 }}>
            {llmConfig.enabled && llmConfig.apiKey ? `LLM · ${llmConfig.model}` : '离线引擎就绪'}
          </Tag>
        </div>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      width={580}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <Input.TextArea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="输入自然语言场景指令，例如：搭一个展台并放一个拉丝黄铜环结，开启镜面反射展台和悬停轻浮交互..."
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault();
                handleRun();
              }
            }}
            autoFocus
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            loading={running}
            onClick={() => handleRun()}
            style={{ height: 'auto' }}
          >
            执行
          </Button>
        </div>

        {/* 快捷灵感提示词 */}
        <div>
          <div style={{ fontSize: 11, color: 'var(--studio-text-muted)', marginBottom: 6 }}>
            <ThunderboltOutlined /> 一键试玩自然语言指令：
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {AI_PROMPT_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleRun(s)}
                style={{
                  fontSize: 11,
                  padding: '4px 8px',
                  borderRadius: 5,
                  border: '1px solid var(--studio-border-subtle)',
                  background: 'var(--studio-bg-surface)',
                  color: 'var(--studio-text-secondary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* 执行记录 */}
        {logs.length > 0 && (
          <div
            style={{
              maxHeight: 200,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              padding: 8,
              borderRadius: 6,
              background: 'var(--studio-bg-surface)',
              border: '1px solid var(--studio-border-subtle)',
            }}
          >
            {logs.map((item, idx) => (
              <div
                key={idx}
                style={{
                  paddingBottom: idx < logs.length - 1 ? 8 : 0,
                  borderBottom: idx < logs.length - 1 ? '1px solid var(--studio-border-subtle)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ fontWeight: 500, color: 'var(--studio-text)' }}>“{item.prompt}”</span>
                  <span style={{ fontSize: 10, color: 'var(--studio-text-muted)' }}>{item.engine}</span>
                </div>
                {item.results.map((line, i) => (
                  <div key={i} style={{ fontSize: 11, color: '#93c5fd', lineHeight: 1.5 }}>
                    • {line}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* 可选自定义 OpenAI 兼容模型配置 */}
        <Collapse
          ghost
          size="small"
          items={[
            {
              key: 'llm',
              label: (
                <span style={{ fontSize: 12, color: 'var(--studio-text-secondary)' }}>
                  <SettingOutlined /> 自定义大模型 API（可选，默认使用零成本内置离线引擎）
                </span>
              ),
              children: (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12 }}>启用外部 OpenAI 兼容 API</span>
                    <Switch
                      size="small"
                      checked={llmConfig.enabled}
                      onChange={(enabled) => updateLlm({ enabled })}
                    />
                  </div>
                  <Input
                    size="small"
                    addonBefore="Base URL"
                    value={llmConfig.baseUrl}
                    onChange={(e) => updateLlm({ baseUrl: e.target.value })}
                    placeholder="https://api.openai.com/v1"
                  />
                  <Input.Password
                    size="small"
                    addonBefore="API Key"
                    value={llmConfig.apiKey}
                    onChange={(e) => updateLlm({ apiKey: e.target.value })}
                    placeholder="仅保存在本地浏览器 localStorage"
                  />
                  <Input
                    size="small"
                    addonBefore="Model"
                    value={llmConfig.model}
                    onChange={(e) => updateLlm({ model: e.target.value })}
                    placeholder="gpt-4o-mini / deepseek-chat / qwen-plus"
                  />
                </div>
              ),
            },
          ]}
        />
      </div>
    </Modal>
  );
};
