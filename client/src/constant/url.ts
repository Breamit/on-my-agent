
const REQUEST = 'http://localhost:8000/api/v1'
const LOGIN_URL = REQUEST + '/user/login'
const GET_USER_BASE_INFO = REQUEST + '/user/me'

const MODEL_LIST_URL = REQUEST + '/model/list'
const MODEL_NEW_URL = REQUEST + '/model/new'
const MODEL_MODIFY_URL = REQUEST + '/model/modify'
const MODEL_DELETE_URL = REQUEST + '/model/delete'

const PROMPT_LIST_URL = REQUEST + '/prompt/list'
const PROMPT_NEW_URL = REQUEST + '/prompt/new'
const PROMPT_MODIFY_URL = REQUEST + '/prompt/modify'
const PROMPT_DELETE_URL = REQUEST + '/prompt/delete'

const SESSION_NEW_URL = REQUEST + '/session/new'
const SESSION_TITLE_URL = REQUEST + '/session/title'
const SESSION_LIST_URL = REQUEST + '/session/list'
const SESSION_DETAIL_URL = REQUEST + '/session/detail'
const SESSION_MODIFY_URL = REQUEST + '/session/modify'
const SESSION_DELETE_URL = REQUEST + '/session/delete'

export {
    REQUEST,
    LOGIN_URL,
    GET_USER_BASE_INFO,
    MODEL_LIST_URL,
    MODEL_NEW_URL,
    MODEL_MODIFY_URL,
    MODEL_DELETE_URL,
    PROMPT_LIST_URL,
    PROMPT_NEW_URL,
    PROMPT_MODIFY_URL,
    PROMPT_DELETE_URL,
    SESSION_NEW_URL,
    SESSION_TITLE_URL,
    SESSION_LIST_URL,
    SESSION_DETAIL_URL,
    SESSION_MODIFY_URL,
    SESSION_DELETE_URL,
}
