package com.ambreEcom.core.exception;

public class ResponseStatusException extends RuntimeException{
    public ResponseStatusException(String message){
        super(message);
    }
}
