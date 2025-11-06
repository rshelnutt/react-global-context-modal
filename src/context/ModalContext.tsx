import type React from 'react'
import { createContext, useCallback, useContext, useRef, useState } from 'react'

/**
 * Modal instance interface - represents a single modal in the stack
 */
interface ModalInstance {
  id: string
  component: React.ComponentType<any>
  props: any
  resolve: (value: any) => void
  reject: (error: any) => void
  isOpen: boolean
}

/**
 * Modal manager context value
 */
interface ModalManagerContextValue {
  openModal: <TProps, TResult>(
    component: React.ComponentType<TProps>,
    props: TProps
  ) => Promise<TResult>
  closeModal: (id: string) => void
  updateModalState: (id: string, isOpen: boolean) => void
}

/**
 * Modal instance context value - provides modal control to the modal component
 */
interface ModalInstanceContextValue {
  modalId: string
  isOpen: boolean
  hide: () => void
  resolve: (value: any) => void
  reject: (error: any) => void
}

/**
 * Modal Manager Context
 * @internal - Used internally by the modal system
 */
export const ModalManagerContext =
  createContext<ModalManagerContextValue | null>(null)

/**
 * Modal Instance Context
 * @internal - Used internally by the modal system
 */
export const ModalInstanceContext =
  createContext<ModalInstanceContextValue | null>(null)

/**
 * Modal Provider Component
 *
 * This component manages the modal stack and renders all active modals.
 * It should be placed at the root of your application.
 *
 * @example
 * ```tsx
 * <ModalProvider>
 *   <App />
 * </ModalProvider>
 * ```
 */
export const ModalProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [modals, setModals] = useState<ModalInstance[]>([])
  const modalIdCounter = useRef(0)

  /**
   * Opens a new modal and returns a promise that resolves when the modal is closed
   */
  const openModal = useCallback(
    <TProps, TResult>(
      component: React.ComponentType<TProps>,
      props: TProps
    ): Promise<TResult> => {
      return new Promise<TResult>((resolve, reject) => {
        const id = `modal-${++modalIdCounter.current}`

        const newModal: ModalInstance = {
          id,
          component,
          props,
          resolve,
          reject,
          isOpen: true
        }

        setModals((prev) => [...prev, newModal])
      })
    },
    []
  )

  /**
   * Closes a modal by ID and removes it from the stack
   */
  const closeModal = useCallback((id: string) => {
    setModals((prev) => prev.filter((modal) => modal.id !== id))
  }, [])

  /**
   * Updates the open state of a modal (for animations)
   */
  const updateModalState = useCallback((id: string, isOpen: boolean) => {
    setModals((prev) =>
      prev.map((modal) => (modal.id === id ? { ...modal, isOpen } : modal))
    )
  }, [])

  const contextValue: ModalManagerContextValue = {
    openModal,
    closeModal,
    updateModalState
  }

  return (
    <ModalManagerContext.Provider value={contextValue}>
      {children}
      {modals.map((modal) => (
        <ModalRenderer key={modal.id} modal={modal} />
      ))}
    </ModalManagerContext.Provider>
  )
}

/**
 * Internal component that renders a single modal instance
 */
const ModalRenderer: React.FC<{ modal: ModalInstance }> = ({ modal }) => {
  const Component = modal.component

  return (
    <ModalInstanceProvider
      modalId={modal.id}
      resolve={modal.resolve}
      reject={modal.reject}
      isOpen={modal.isOpen}
    >
      <Component {...modal.props} />
    </ModalInstanceProvider>
  )
}

/**
 * Modal instance provider - wraps each modal component
 */
const ModalInstanceProvider: React.FC<{
  modalId: string
  resolve: (value: any) => void
  reject: (error: any) => void
  isOpen: boolean
  children: React.ReactNode
}> = ({ modalId, resolve, reject, isOpen, children }) => {
  const context = useContext(ModalManagerContext)

  if (!context) {
    throw new Error('ModalInstanceProvider must be used within ModalProvider')
  }

  const { closeModal, updateModalState } = context

  const hide = useCallback(() => {
    // First update the state to trigger close animation
    updateModalState(modalId, false)

    // Remove from DOM after animation completes so modal disappears smoothly
    // Dialog with a 200ms animation duration, so 300ms should be safe
    setTimeout(() => {
      closeModal(modalId)
    }, 300)
  }, [modalId, closeModal, updateModalState])

  const contextValue: ModalInstanceContextValue = {
    modalId,
    isOpen,
    hide,
    resolve,
    reject
  }

  return (
    <ModalInstanceContext.Provider value={contextValue}>
      {children}
    </ModalInstanceContext.Provider>
  )
}
