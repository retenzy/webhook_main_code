export function httpResponse(type, data = []) {
    if (type == "INTERNAL_SERVER_ERROR") {
        return {
            code: 500,
            message: "Internal server error"
        }
    }
    if (type == "SUCCESS") {
        return {
            code: 200,
            message: 'Success',
            data: data
        }
    }
    if (type == "NO_DATA") {
        return {
            code: 400,
            message: 'Data not found'
        }
    }
    return {
            code: 402,
            message: "Bad Request"
        }
}
