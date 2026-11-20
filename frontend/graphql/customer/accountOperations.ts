import { gql } from "@apollo/client";

export const CUSTOMER_ME = gql`
  query CustomerMe {
    customerMe {
      id firstName lastName email phoneCode phone
      addresses {
        id addressName firstName lastName companyName addressLine1 addressLine2
        city state postalCode countryCode phoneCode phone isDefault
      }
    }
  }
`;
export const CUSTOMER_LOGIN = gql`
  mutation CustomerLogin($email: String!, $password: String!) { customerLogin(email: $email, password: $password) }
`;
export const CUSTOMER_REGISTER = gql`
  mutation CustomerRegister($input: CreateCustomerInput!) { customerRegister(input: $input) }
`;
export const CUSTOMER_REQUEST_VERIFICATION = gql`
  mutation CustomerRequestVerification($email: String!) { customerRequestVerification(email: $email) }
`;
export const CUSTOMER_VERIFY = gql`
  mutation CustomerVerifyEmail($token: String!, $password: String!) { customerVerifyEmail(token: $token, password: $password) }
`;
export const CUSTOMER_FORGOT = gql`
  mutation CustomerRequestPasswordReset($email: String!) { customerRequestPasswordReset(email: $email) }
`;
export const CUSTOMER_RESET = gql`
  mutation CustomerResetPassword($token: String!, $password: String!) { customerResetPassword(token: $token, password: $password) }
`;
export const CUSTOMER_REFRESH = gql`mutation CustomerRefresh { customerRefresh }`;
export const CUSTOMER_LOGOUT = gql`mutation CustomerLogout { customerLogout }`;
export const UPDATE_PROFILE = gql`
  mutation UpdateMyCustomerProfile($input: CustomerProfileInput!) { updateMyCustomerProfile(input: $input) { id } }
`;
export const ADD_ADDRESS = gql`
  mutation AddMyCustomerAddress($input: CustomerAddressInput!) { addMyCustomerAddress(input: $input) { id } }
`;
export const UPDATE_ADDRESS = gql`
  mutation UpdateMyCustomerAddress($id: Int!, $input: CustomerAddressInput!) { updateMyCustomerAddress(id: $id, input: $input) { id } }
`;
export const DEFAULT_ADDRESS = gql`
  mutation MakeDefaultMyCustomerAddress($id: Int!) { makeDefaultMyCustomerAddress(id: $id) { id } }
`;
export const DELETE_ADDRESS = gql`
  mutation DeleteMyCustomerAddress($id: Int!) { deleteMyCustomerAddress(id: $id) }
`;
