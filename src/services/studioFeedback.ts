/**
 * 全局暗色主题反馈桥接器（StudioFeedback）
 * 通过 Ant Design <App> 上下文的 App.useApp() 注入 message / modal / notification，
 * 彻底杜绝静态 message.* / Modal.confirm 脱离 ConfigProvider 弹出白色原生亮色主题弹窗的问题。
 */

import React, { useEffect } from 'react';
import { App, Modal as staticModal, message as staticMessage, notification as staticNotification } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';
import type { ModalStaticFunctions } from 'antd/es/modal/confirm';
import type { NotificationInstance } from 'antd/es/notification/interface';

let messageApi: MessageInstance = staticMessage;
let modalApi: Omit<ModalStaticFunctions, 'warn'> = staticModal as unknown as Omit<ModalStaticFunctions, 'warn'>;
let notificationApi: NotificationInstance = staticNotification;

export const StudioFeedbackBridge: React.FC = () => {
  const { message, modal, notification } = App.useApp();

  useEffect(() => {
    messageApi = message;
    modalApi = modal;
    notificationApi = notification;
  }, [message, modal, notification]);

  return null;
};

export const studioMessage: MessageInstance = new Proxy({} as MessageInstance, {
  get(_target, prop: keyof MessageInstance) {
    const fn = messageApi[prop];
    return typeof fn === 'function' ? fn.bind(messageApi) : fn;
  },
});

export const studioModal: Omit<ModalStaticFunctions, 'warn'> = new Proxy(
  {} as Omit<ModalStaticFunctions, 'warn'>,
  {
    get(_target, prop: keyof Omit<ModalStaticFunctions, 'warn'>) {
      const fn = modalApi[prop];
      return typeof fn === 'function' ? fn.bind(modalApi) : fn;
    },
  }
);

export const studioNotification: NotificationInstance = new Proxy({} as NotificationInstance, {
  get(_target, prop: keyof NotificationInstance) {
    const fn = notificationApi[prop];
    return typeof fn === 'function' ? fn.bind(notificationApi) : fn;
  },
});
