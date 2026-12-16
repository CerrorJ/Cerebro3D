/**
 * 真实可执行的编辑器命令栈（Undo / Redo / 点击历史记录任意跳转）
 */

import { useRef, useState, useCallback } from 'react';
import { useAppDispatch } from '@/store';
import {
  addRecord,
  undo as undoHistoryAction,
  redo as redoHistoryAction,
  jumpToRecordById,
  appendLog,
} from '@/store/slices/historySlice';
import type {
  HistoryActionType,
  HistoryTargetType,
} from '@/components/ProjectEditor/rightPanels/types/HistoryPanel.types';

export interface EditorCommand {
  id: string;
  description: string;
  actionType: HistoryActionType;
  targetType: HistoryTargetType;
  targetName: string;
  /** 可选防抖合并键：450ms 内连续同键操作自动合并为单条 Undo */
  mergeKey?: string;
  timestamp?: number;
  undo: () => void;
  redo: () => void;
}

export interface UseEditorCommandsResult {
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  pushCommand: (cmd: Omit<EditorCommand, 'id'>) => string;
  performUndo: () => EditorCommand | null;
  performRedo: () => EditorCommand | null;
  jumpToCommand: (recordId: string) => { jumped: boolean; description?: string };
  clearCommands: () => void;
}

const MAX_STACK = 60;

export const useEditorCommands = (): UseEditorCommandsResult => {
  const dispatch = useAppDispatch();
  // 使用线性命令列表 + pointer 指针，既支持 Undo/Redo 又支持点击任意历史记录跳转
  const commandsRef = useRef<EditorCommand[]>([]);
  const pointerRef = useRef<number>(-1);
  const [, setVersion] = useState(0);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  const pushCommand = useCallback(
    (cmd: Omit<EditorCommand, 'id'>): string => {
      const now = Date.now();
      const topCmd = pointerRef.current >= 0 ? commandsRef.current[pointerRef.current] : null;

      // 连续同对象滑动/拖拽数值时自动合并到同一条撤销记录（保留首次 undo 与最新 redo）
      if (
        cmd.mergeKey &&
        topCmd &&
        topCmd.mergeKey === cmd.mergeKey &&
        topCmd.timestamp &&
        now - topCmd.timestamp < 450 &&
        pointerRef.current === commandsRef.current.length - 1
      ) {
        topCmd.redo = cmd.redo;
        topCmd.description = cmd.description;
        topCmd.timestamp = now;
        bump();
        return topCmd.id;
      }

      const id = `cmd_${now}_${Math.random().toString(36).slice(2, 7)}`;
      const fullCmd: EditorCommand = { ...cmd, id, timestamp: now };

      // 截断当前指针之后的未来分支
      commandsRef.current = commandsRef.current.slice(0, pointerRef.current + 1);
      commandsRef.current.push(fullCmd);
      pointerRef.current = commandsRef.current.length - 1;

      if (commandsRef.current.length > MAX_STACK) {
        commandsRef.current.shift();
        pointerRef.current -= 1;
      }

      dispatch(
        addRecord({
          id,
          actionType: cmd.actionType,
          targetType: cmd.targetType,
          targetName: cmd.targetName,
          description: cmd.description,
        })
      );
      dispatch(appendLog('info', cmd.description));
      bump();
      return id;
    },
    [dispatch, bump]
  );

  const performUndo = useCallback((): EditorCommand | null => {
    if (pointerRef.current < 0) return null;
    const cmd = commandsRef.current[pointerRef.current];
    if (!cmd) return null;
    try {
      cmd.undo();
      pointerRef.current -= 1;
      dispatch(undoHistoryAction());
      dispatch(appendLog('info', `撤销：${cmd.description}`));
      bump();
      return cmd;
    } catch (error) {
      dispatch(
        appendLog(
          'error',
          `撤销失败：${error instanceof Error ? error.message : '未知错误'}`
        )
      );
      return null;
    }
  }, [dispatch, bump]);

  const performRedo = useCallback((): EditorCommand | null => {
    if (pointerRef.current >= commandsRef.current.length - 1) return null;
    const nextPtr = pointerRef.current + 1;
    const cmd = commandsRef.current[nextPtr];
    if (!cmd) return null;
    try {
      cmd.redo();
      pointerRef.current = nextPtr;
      dispatch(redoHistoryAction());
      dispatch(appendLog('info', `重做：${cmd.description}`));
      bump();
      return cmd;
    } catch (error) {
      dispatch(
        appendLog(
          'error',
          `重做失败：${error instanceof Error ? error.message : '未知错误'}`
        )
      );
      return null;
    }
  }, [dispatch, bump]);

  const jumpToCommand = useCallback(
    (recordId: string): { jumped: boolean; description?: string } => {
      const targetIdx = commandsRef.current.findIndex((c) => c.id === recordId);
      if (targetIdx < 0) {
        return { jumped: false };
      }

      const currentIdx = pointerRef.current;
      if (targetIdx === currentIdx) {
        return { jumped: false };
      }

      try {
        if (targetIdx < currentIdx) {
          for (let i = currentIdx; i > targetIdx; i--) {
            commandsRef.current[i].undo();
          }
        } else {
          for (let i = currentIdx + 1; i <= targetIdx; i++) {
            commandsRef.current[i].redo();
          }
        }
        pointerRef.current = targetIdx;
        const targetCmd = commandsRef.current[targetIdx];
        dispatch(jumpToRecordById(recordId));
        dispatch(appendLog('info', `历史跳转至：${targetCmd.description}`));
        bump();
        return { jumped: true, description: targetCmd.description };
      } catch (error) {
        dispatch(
          appendLog(
            'error',
            `历史跳转失败：${error instanceof Error ? error.message : '未知错误'}`
          )
        );
        return { jumped: false };
      }
    },
    [dispatch, bump]
  );

  const clearCommands = useCallback(() => {
    commandsRef.current = [];
    pointerRef.current = -1;
    bump();
  }, [bump]);

  const canUndo = pointerRef.current >= 0;
  const canRedo = pointerRef.current < commandsRef.current.length - 1;

  return {
    canUndo,
    canRedo,
    undoCount: pointerRef.current + 1,
    redoCount: commandsRef.current.length - 1 - pointerRef.current,
    pushCommand,
    performUndo,
    performRedo,
    jumpToCommand,
    clearCommands,
  };
};
