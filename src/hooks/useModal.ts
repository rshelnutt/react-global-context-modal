import {
  ModalInstanceContext,
  ModalManagerContext
} from '@/context/ModalContext.tsx'
import type React from 'react'
import { useCallback, useContext } from 'react'

/**
 * Modal control interface (used inside modal components)
 */
export interface ModalControl<TResult = any> {
  hide: () => void
  resolve: (value: TResult) => void
  reject: (error: any) => void
  // Dialog binding props
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Modal controller interface (returned by useModal hook)
 */
export interface ModalController<TProps, TResult> {
  show: (props?: TProps) => Promise<TResult>
}

/**
 * Type for a modal created by Modal.create()
 */
export type ModalDefinition<TProps extends Record<string, any>, TResult> = {
  __component: React.ComponentType<TProps>
  __propsType?: TProps
  __resultType?: TResult
}

/**
 * Hook to control a modal from within a modal component
 * This is used INSIDE the modal component created by Modal.create()
 *
 * @example
 * ```tsx
 * const UserModalComponent = ({ user }) => {
 *   const modal = useModalControl<User>()
 *
 *   const handleSave = () => {
 *     modal.resolve(newUser)
 *     modal.hide()
 *   }
 *
 *   return (
 *     <Dialog {...modal}>
 *       <DialogContent>...</DialogContent>
 *     </Dialog>
 *   )
 * }
 * ```
 */
export const useModalControl = <TResult = any>(): ModalControl<TResult> => {
  const context = useContext(ModalInstanceContext)

  if (!context) {
    throw new Error(
      'useModalControl must be used within a modal component created by Modal.create()'
    )
  }

  const onOpenChange = (open: boolean) => {
    if (!open) {
      context.hide()
    }
  }

  return {
    hide: context.hide,
    resolve: context.resolve,
    reject: context.reject,
    open: context.isOpen,
    onOpenChange
  }
}

/**
 * Hook to get a modal controller for opening modals
 * This is used OUTSIDE the modal component to open it
 *
 * @example
 * ```tsx
 * const UserModal = Modal.create<{ user?: User }, User>(UserModalComponent)
 *
 * function MyComponent() {
 *   const userModal = useModal(UserModal)
 *
 *   const handleNewUser = () => {
 *     userModal.show().then((newUser) => {
 *       console.log('Created:', newUser)
 *     })
 *   }
 *
 *   const handleEditUser = (user) => {
 *     userModal.show({ user }).then((updatedUser) => {
 *       console.log('Updated:', updatedUser)
 *     })
 *   }
 *
 *   return (
 *     <div>
 *       <button onClick={handleNewUser}>New User</button>
 *       <button onClick={() => handleEditUser(existingUser)}>Edit User</button>
 *     </div>
 *   )
 * }
 * ```
 */
export const useModal = <TProps extends Record<string, any>, TResult>(
  modalDefinition: ModalDefinition<TProps, TResult>
): ModalController<TProps, TResult> => {
  const context = useContext(ModalManagerContext)

  if (!context) {
    throw new Error('useModal must be used within ModalProvider')
  }

  const { openModal } = context

  const show = useCallback(
    (props?: TProps): Promise<TResult> => {
      return openModal<TProps, TResult>(
        modalDefinition.__component,
        (props || {}) as TProps
      )
    },
    [openModal, modalDefinition]
  )

  return { show }
}

/**
 * Modal namespace with create method
 *
 * @example
 * ```tsx
 * const UserModal = Modal.create<{ user?: User }, User>(({ user }) => {
 *   const modal = useModalControl<User>()
 *   return <Dialog {...modal}>...</Dialog>
 * })
 *
 * // Usage with useModal hook
 * const userModal = useModal(UserModal)
 * const result = await userModal.show({ user: existingUser })
 * ```
 */
export const Modal = {
  create: <TProps extends Record<string, any> = {}, TResult = void>(
    component: React.ComponentType<TProps>
  ): ModalDefinition<TProps, TResult> => {
    return {
      __component: component
    } as ModalDefinition<TProps, TResult>
  }
}
